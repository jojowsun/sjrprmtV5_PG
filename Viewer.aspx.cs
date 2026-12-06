using System;
using System.Collections.Generic;
using System.Configuration;
using System.Globalization;
using System.Linq;
using System.Web.Script.Serialization;
using NpgsqlTypes;
using System.Web;
using System.Web.UI;
using System.Web.UI.WebControls;
using System.Data;
using System.IO;
using Npgsql;

public partial class Viewer : System.Web.UI.Page
{
    // PostgreSQL folds unquoted identifiers to lower case (gisapp.cup_project_hdr_view, ...)
    public const string _tblCUP = "GISAPP.CUP_PROJECT_HDR_VIEW ";
    public const string _tblERP = "GISAPP.ERP_PROJECT_HDR_VIEW ";

    // Spatial intersect test. In PostgreSQL this returns a boolean (Oracle returned 1/0).
    //   Esri ST_Geometry (enterprise geodatabase): "sde.st_intersects({0}, {1})"
    //   PostGIS geometry:                         "ST_Intersects({0}, {1})"
    private const string SpatialIntersects = "sde.st_intersects({0}, {1})";

    // Connection string is defined in Web.config <connectionStrings name="PermitDb">
    private static string ConnString
    {
        get { return ConfigurationManager.ConnectionStrings["PermitDb"].ConnectionString; }
    }

    // Where the app connects (no password), shown in debug error messages to diagnose
    // "relation does not exist" errors caused by connecting to the wrong database/server.
    private static string ConnTarget()
    {
        // Ask the server itself, because a host name can resolve to a different server from the web server.
        try
        {
            using (NpgsqlConnection conn = new NpgsqlConnection(ConnString))
            using (NpgsqlCommand cmd = new NpgsqlCommand(
                "select 'server=' || coalesce(host(inet_server_addr()), 'local socket') || ':' || coalesce(inet_server_port()::text, '')"
                + " || ', started=' || pg_postmaster_start_time()::text"
                + " || ', database=' || current_database() || ', user=' || current_user"
                + " || ', search_path=' || current_setting('search_path')"
                + " || ', gislib schema=' || coalesce((select 'yes, usage=' || has_schema_privilege('gislib', 'USAGE')::text from pg_namespace where nspname = 'gislib'), 'NOT FOUND')"
                + " || ', gislib.majorbasin=' || coalesce(to_regclass('gislib.majorbasin')::text, 'NOT FOUND')", conn))
            {
                conn.Open();
                return "[" + Convert.ToString(cmd.ExecuteScalar(), CultureInfo.InvariantCulture) + "]";
            }
        }
        catch (Exception ex)
        {
            return "[diagnostic failed: " + ex.Message + "]";
        }
    }

    protected void Page_Load(object sender, EventArgs e)
    {

    }
    protected void GridView1_DataBound(object sender, EventArgs e)
    {
        ScriptManager.RegisterStartupScript(UpdatePanel1, GetType(), "closeT", "hideBusy();", true);
    }

    private static string AndClause(string sWhere, string clause)
    {
        if (string.IsNullOrEmpty(clause)) return sWhere;
        if (string.IsNullOrEmpty(sWhere)) return clause;
        return sWhere + " and " + clause;
    }

    private const int MaxTextLength = 200;
    private const int MaxIds = 50000;
    private static readonly string[] AllowedStatus = { "Issued", "Pending", "Closed" };

    // Thrown when the posted search criteria are missing or invalid.
    private class InvalidCriteriaException : Exception
    {
        public InvalidCriteriaException(string message) : base(message) { }
    }

    private static long ToLong(object v)
    {
        long n;
        string s = Convert.ToString(v, CultureInfo.InvariantCulture);
        if (!long.TryParse(s, NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture, out n))
            throw new InvalidCriteriaException("Invalid number: " + s);
        return n;
    }

    private static string ToText(Dictionary<string, object> crit, string key)
    {
        object v;
        string s = crit.TryGetValue(key, out v) && v != null ? Convert.ToString(v, CultureInfo.InvariantCulture).Trim() : "";
        if (s.Length == 0 || s.Length > MaxTextLength)
            throw new InvalidCriteriaException("Invalid text value for " + key);
        return s;
    }

    private static IEnumerable<object> ToList(Dictionary<string, object> crit, string key)
    {
        object v;
        if (!crit.TryGetValue(key, out v) || !(v is System.Collections.IEnumerable) || v is string)
            throw new InvalidCriteriaException("Missing list " + key);
        return ((System.Collections.IEnumerable)v).Cast<object>();
    }

    // Adds a parameter WITHOUT a fixed type (sent to PostgreSQL as "unknown"), so the server infers
    // the type from the column it is compared with - exactly like a literal in the old SQL string.
    // AddWithValue(long) sends bigint / text / bigint[], which fails with
    // "operator does not exist: character varying = bigint" when the column is varchar (e.g. reg_id, nest_id).
    private static void AddParam(NpgsqlCommand cmd, string name, object value)
    {
        string s;
        long[] arr = value as long[];
        if (arr != null)
            s = "{" + string.Join(",", arr.Select(x => x.ToString(CultureInfo.InvariantCulture))) + "}";
        else
            s = Convert.ToString(value, CultureInfo.InvariantCulture);
        cmd.Parameters.Add(new NpgsqlParameter(name, NpgsqlDbType.Unknown) { Value = s });
    }

    // "Contains" match for LIKE: escapes the LIKE wildcards in the user's value.
    private static string LikeContains(string s)
    {
        return "%" + s.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_") + "%";
    }

    // Permits (from the permit boundary layer) that intersect the selected area-of-interest polygons.
    private static string AoiJoin(string aoiTable, string aoiCondition, string permitTable)
    {
        return "(offcl_prmt_id, seq_no) in (select b.offcl_prmt_id, b.seq_no from " + aoiTable + " a, " + permitTable + " b "
             + "where " + aoiCondition + " and " + string.Format(SpatialIntersects, "b.shape", "a.shape")
             + " group by b.offcl_prmt_id, b.seq_no)";
    }

    // Builds the WHERE clause from the posted search criteria (hidden field hidcrit, JSON values only).
    // All table/column names are fixed in this method; every user value is passed as a parameter on cmd.
    private string BuildWhere(NpgsqlCommand cmd)
    {
        string c = hidc.Value;
        if (c != "6" && c != "7" && c != "8")
            throw new InvalidCriteriaException("Invalid permit type");
        bool wells = (c == "7");

        Dictionary<string, object> crit;
        try
        {
            crit = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(hidcrit.Value ?? "");
        }
        catch (Exception)
        {
            // malformed JSON, or JSON that is not an object
            crit = null;
        }
        if (crit == null)
            throw new InvalidCriteriaException("No search criteria");

        object typeObj;
        string type = crit.TryGetValue("type", out typeObj) ? Convert.ToString(typeObj, CultureInfo.InvariantCulture) : "";
        string permitTable = (c == "8") ? "reglib.cupbnd_sde" : "reglib.erpsde";
        string sWhere;

        switch (type)
        {
            case "basin":
                if (wells) throw new InvalidCriteriaException("Not supported for wells");
                AddParam(cmd, "aoi", LikeContains(ToText(crit, "value")));
                sWhere = AoiJoin("gislib.MajorBasin", "a.majorbasinname like @aoi", permitTable);
                break;

            case "regbasin":
                {
                    if (wells) throw new InvalidCriteriaException("Not supported for wells");
                    long regId = ToLong(crit.ContainsKey("value") ? crit["value"] : null);
                    // negative values identify nested basins (NEST_ID), positive values REG_ID
                    AddParam(cmd, "aoi", Math.Abs(regId));
                    sWhere = AoiJoin("reglib.mitigation_basin_reg", regId < 0 ? "a.nest_id = @aoi" : "a.reg_id = @aoi", permitTable);
                    break;
                }

            case "county":
                AddParam(cmd, "aoi", LikeContains(ToText(crit, "value")));
                sWhere = wells ? "county like @aoi" : AoiJoin("gislib.bnd_024k_county", "a.county like @aoi", permitTable);
                break;

            case "city":
                if (wells) throw new InvalidCriteriaException("Not supported for wells");
                AddParam(cmd, "aoi", LikeContains(ToText(crit, "value")));
                sWhere = AoiJoin("gislib.bnd_100k_city_tiger2000", "a.name like @aoi", permitTable);
                break;

            case "ids":
                {
                    // permit ids (or WCR numbers for wells) found by the map searches
                    long[] ids = ToList(crit, "ids").Select(ToLong).Distinct().ToArray();
                    if (ids.Length == 0 || ids.Length > MaxIds)
                        throw new InvalidCriteriaException("Invalid id list");
                    AddParam(cmd, "ids", ids);
                    sWhere = (wells ? "wcr" : "offcl_prmt_id") + " = any(@ids)";
                    break;
                }

            case "permitpairs":
                {
                    // permit number/sequence pairs found by the map service (CUP basin search):
                    // ids[i] and seqs[i] form one pair
                    if (wells) throw new InvalidCriteriaException("Not supported for wells");
                    long[] pids = ToList(crit, "ids").Select(ToLong).ToArray();
                    long[] seqs = ToList(crit, "seqs").Select(ToLong).ToArray();
                    if (pids.Length == 0 || pids.Length > MaxIds || seqs.Length != pids.Length)
                        throw new InvalidCriteriaException("Invalid permit list");
                    string[] keys = pids.Select((id, k) => id.ToString(CultureInfo.InvariantCulture) + "-" + seqs[k].ToString(CultureInfo.InvariantCulture))
                                        .Distinct().ToArray();
                    AddParam(cmd, "pids", pids.Distinct().ToArray());
                    // keys hold only digits, '-' and a sign, so they need no quoting in the array literal
                    cmd.Parameters.Add(new NpgsqlParameter("pkeys", NpgsqlDbType.Unknown) { Value = "{" + string.Join(",", keys) + "}" });
                    // the first test can use an index on offcl_prmt_id; the second keeps only the exact pairs
                    sWhere = "offcl_prmt_id = any(@pids) and (offcl_prmt_id || '-' || seq_no) = any(@pkeys)";
                    break;
                }

            case "permits":
                {
                    if (wells) throw new InvalidCriteriaException("Not supported for wells");
                    List<string> parts = new List<string>();
                    int i = 0;
                    foreach (object item in ToList(crit, "permits"))
                    {
                        Dictionary<string, object> p = item as Dictionary<string, object>;
                        if (p == null || !p.ContainsKey("id")) throw new InvalidCriteriaException("Invalid permit");
                        if (i >= 1000) throw new InvalidCriteriaException("Too many permits");
                        AddParam(cmd, "p" + i, ToLong(p["id"]));
                        if (p.ContainsKey("seq") && p["seq"] != null)
                        {
                            AddParam(cmd, "s" + i, ToLong(p["seq"]));
                            parts.Add("(offcl_prmt_id = @p" + i + " and seq_no = @s" + i + ")");
                        }
                        else
                        {
                            parts.Add("(offcl_prmt_id = @p" + i + ")");
                        }
                        i++;
                    }
                    if (parts.Count == 0) throw new InvalidCriteriaException("No permits");
                    sWhere = "(" + string.Join(" or ", parts) + ")";
                    break;
                }

            case "project":
                if (wells) throw new InvalidCriteriaException("Not supported for wells");
                AddParam(cmd, "txt", LikeContains(ToText(crit, "value").ToUpperInvariant()));
                sWhere = "upper(prmt_proj_nm) like @txt";
                break;

            case "applicant":
                if (wells) throw new InvalidCriteriaException("Not supported for wells");
                AddParam(cmd, "txt", LikeContains(ToText(crit, "value").ToUpperInvariant()));
                sWhere = "upper(applicant) like @txt";
                break;

            case "license":
                if (!wells) throw new InvalidCriteriaException("Only supported for wells");
                AddParam(cmd, "lic", ToLong(crit.ContainsKey("value") ? crit["value"] : null));
                sWhere = "licno = @lic";
                break;

            default:
                throw new InvalidCriteriaException("Unknown search type");
        }

        // date range (mm/dd/yyyy from the page), passed as date parameters
        string dateFld = wells ? "cmp_dt" : "prmt_issue_dt";
        DateTime d;
        if (!string.IsNullOrEmpty(hidt1.Value))
        {
            if (!DateTime.TryParseExact(hidt1.Value, "M/d/yyyy", CultureInfo.InvariantCulture, DateTimeStyles.None, out d))
                throw new InvalidCriteriaException("Invalid from date");
            cmd.Parameters.Add(new NpgsqlParameter("dt1", NpgsqlDbType.Date) { Value = d });
            sWhere = AndClause(sWhere, dateFld + " >= @dt1");
        }
        if (!string.IsNullOrEmpty(hidt2.Value))
        {
            if (!DateTime.TryParseExact(hidt2.Value, "M/d/yyyy", CultureInfo.InvariantCulture, DateTimeStyles.None, out d))
                throw new InvalidCriteriaException("Invalid to date");
            cmd.Parameters.Add(new NpgsqlParameter("dt2", NpgsqlDbType.Date) { Value = d });
            sWhere = AndClause(sWhere, dateFld + " <= @dt2");
        }

        // permit status (permits only), restricted to the values offered in the page
        string stts = hidst.Value;
        if (!wells && !string.IsNullOrEmpty(stts))
        {
            if (!AllowedStatus.Contains(stts))
                throw new InvalidCriteriaException("Invalid status");
            string sttsfld = (c == "8") ? "permit_status" : "prmt_stts";
            AddParam(cmd, "stts", stts);
            sWhere = AndClause(sWhere, sttsfld + " = @stts");
        }
        if (c == "6" && hidwt.Value == "1")
        {
            sWhere = AndClause(sWhere, "wtlnd_cd = 1");
        }
        return sWhere;
    }

    private static DataTable Fill(NpgsqlCommand cmd)
    {
        DataTable dt = new DataTable();
        using (NpgsqlDataAdapter adapter = new NpgsqlDataAdapter(cmd))
        {
            adapter.Fill(dt);
        }
        return dt;
    }

    protected void btn1_Click(object sender, EventArgs e)
    {
        string c = hidc.Value;
        try
        {
            DataTable dt;
            using (NpgsqlConnection conn = new NpgsqlConnection(ConnString))
            using (NpgsqlCommand comm = new NpgsqlCommand())
            {
                comm.Connection = conn;
                string sWhere = BuildWhere(comm);
                string sql;
                if (c == "8")
                {
                    sql = "select offcl_prmt_id as \"Permit No\", seq_no as \"Sequence No\", prmt_proj_nm as \"Project Name\", applicant as \"Applicant\", "
                        + "mail_addr_dsc as \"Mailing Address\", city_nm as \"City\", zip_no as \"Zip\", to_char(recv_dt, 'MM/DD/YYYY') as \"Received Date\", to_char(prmt_issue_dt, 'MM/DD/YYYY') as \"Issue Date\", "
                        + "to_char(prmt_expir_dt, 'MM/DD/YYYY') as \"Expiration Date\", permit_status as \"Permit Status\", to_char(proj_acrs_qty, '99999999D99') as \"Project Acreage\", "
                        + "proj_totl_well_cnt as \"Total Number of Wells\", proj_totl_pump_cnt as \"Total Number of Pumps\", to_char(allocation, '99999999D99') as \"Cur Year Water Alloc MGY\", type as \"Allocation Sources\" "
                        + "from " + _tblCUP + " where " + sWhere + " group by offcl_prmt_id, seq_no, prmt_proj_nm, applicant, mail_addr_dsc, city_nm, zip_no, recv_dt, prmt_issue_dt, prmt_expir_dt, permit_status, proj_acrs_qty, proj_totl_well_cnt, proj_totl_pump_cnt, allocation, type order by 1, 2";
                }
                else if (c == "6")
                {
                    sql = "select offcl_prmt_id as \"Permit No\", seq_no as \"Sequence No\", prmt_proj_nm as \"Project Name\", applicant as \"Applicant\", mail_addr_dsc as \"Mailing Address\", city_nm as \"City\", zip_no as \"Zip\", to_char(recv_dt, 'MM/DD/YYYY') as \"Received Date\", to_char(prmt_issue_dt, 'MM/DD/YYYY') as \"Issue Date\", "
                        + "to_char(prmt_expir_dt, 'MM/DD/YYYY') as \"Expiration Date\", prmt_stts as \"Permit Status\", to_char(proj_acrs_qty, '99999999D99') as \"Project Acreage\", "
                        + "case when lnd_area_qty is null then '' else 'Avg. ' || lnd_area_qty || ' acres' end as \"Imp Wetlnd Req Mitigation\" from " + _tblERP + " where " + sWhere + " order by 1, 2";
                }
                else
                {
                    sql = "select WCR, FLWELLID, LAT_NO, LONG_NO, CASINGDIA, CASINGDPTH, TOTDPTH, CMP_DT, USETP, ADDR, OWNER, CNTRCT, LICNO, offcl_prmt_id, prmtno, DRILLER, LINK from cmpwell where " + sWhere;
                }
                comm.CommandText = sql;
                dt = Fill(comm);
            }

            if (dt.Rows.Count > 0)
            {
                if (c == "8")
                {
                    GridView1.DataSource = dt;
                    GridView1.DataBind();
                    GridView1.Visible = true;
                    GridView2.Visible = false;
                    GridView3.Visible = false;
                }
                else if (c == "6")
                {
                    GridView2.DataSource = dt;
                    GridView2.DataBind();
                    GridView2.Visible = true;
                    GridView1.Visible = false;
                    GridView3.Visible = false;
                }
                else
                {
                    GridView3.DataSource = dt;
                    GridView3.DataBind();
                    GridView3.Visible = true;
                    GridView2.Visible = false;
                    GridView1.Visible = false;
                }
                UpdatePanel1.Update();
                ScriptManager.RegisterStartupScript(Page, GetType(), "shT", "document.getElementById('dTest').scrollTop=0;", true);
            }
            else
            {
                ScriptManager.RegisterStartupScript(Page, GetType(), "shT2", "alert('No permit found in the area of interest.'); clearMap();", true);
            }
        }
        catch (Exception ex)
        {
            System.Diagnostics.Trace.TraceError("Permit search failed: " + ex);
            // Show the real reason: criteria errors always; database errors only when debug="true" in Web.config.
            string msg = "No permit found.";
            if (ex is InvalidCriteriaException) msg = ex.Message;
            else if (Context.IsDebuggingEnabled) msg = "Search failed: " + ex.Message + " " + ConnTarget();
            ScriptManager.RegisterStartupScript(Page, GetType(), "shT2",
                "alert(" + HttpUtility.JavaScriptStringEncode(msg, true) + "); clearMap();", true);
        }
    }

    protected void imgExcel_Click(object sender, EventArgs e)
    {
        string c = hidc.Value;
        DataTable dt = new DataTable();
        try
        {
            using (NpgsqlConnection conn = new NpgsqlConnection(ConnString))
            using (NpgsqlCommand comm = new NpgsqlCommand())
            {
                comm.Connection = conn;
                string sWhere = BuildWhere(comm);
                string sql;
                if (c == "8")
                {
                    sql = "select offcl_prmt_id as \"Permit No\", seq_no as \"Sequence No\", prmt_proj_nm as \"Project Name\", applicant as \"Applicant\", "
                        + "mail_addr_dsc as \"Mailing Address\", city_nm as \"City\", zip_no as \"Zip\", to_char(recv_dt, 'MM/DD/YYYY') as \"Received Date\", to_char(prmt_issue_dt, 'MM/DD/YYYY') as \"Issue Date\", "
                        + "to_char(prmt_expir_dt, 'MM/DD/YYYY') as \"Expiration Date\", permit_status as \"Permit Status\", to_char(proj_acrs_qty, '99999999D99') as \"Project Acreage\", "
                        + "proj_totl_well_cnt as \"Total Number of Wells\", proj_totl_pump_cnt as \"Total Number of Pumps\", to_char(allocation, '99999999D99') as \"Cur Year Water Alloc.(MGY)\", type as \"Allocation Sources\" "
                        + "from " + _tblCUP + " where " + sWhere + " group by offcl_prmt_id, seq_no, prmt_proj_nm, applicant, mail_addr_dsc, city_nm, zip_no, recv_dt, prmt_issue_dt, prmt_expir_dt, permit_status, proj_acrs_qty, proj_totl_well_cnt, proj_totl_pump_cnt, allocation, type order by 1, 2";
                }
                else if (c == "6")
                {
                    sql = "select offcl_prmt_id as \"Permit No\", seq_no as \"Sequence No\", prmt_proj_nm as \"Project Name\", applicant as \"Applicant\", mail_addr_dsc as \"Mailing Address\", city_nm as \"City\", zip_no as \"Zip\", to_char(recv_dt, 'MM/DD/YYYY') as \"Received Date\", to_char(prmt_issue_dt, 'MM/DD/YYYY') as \"Issue Date\", "
                        + "to_char(prmt_expir_dt, 'MM/DD/YYYY') as \"Expiration Date\", prmt_stts as \"Permit Status\", to_char(proj_acrs_qty, '99999999D99') as \"Project Acreage\", "
                        + "case when lnd_area_qty is null then '' else 'Avg. ' || lnd_area_qty || ' acres' end as \"Imp. Wetlnd Req. Mitigation\" from " + _tblERP + " where " + sWhere + " order by 1, 2";
                }
                else
                {
                    sql = "select WCR as \"Item No\", FLWELLID as \"FL Well ID\", prmtno as \"Permit No\", LAT_NO as \"Latitude\", LONG_NO as \"Longitude\", CASINGDIA as \"Casing Diameter\", CASINGDPTH as \"Casing Depth\", TOTDPTH as \"Total Depth\", CMP_DT as \"Complete Date\", USETP as \"Usage\", ADDR as \"Address\", OWNER as \"Owner\", CNTRCT as \"Contractor\", LICNO as \"License No\", DRILLER as \"Driller\" from cmpwell where " + sWhere;
                }
                comm.CommandText = sql;
                dt = Fill(comm);
            }
        }
        catch (Exception ex)
        {
            System.Diagnostics.Trace.TraceError("Permit export failed: " + ex);
        }

        Response.Clear();
        Response.Buffer = true;
        if (c == "7") { Response.AddHeader("content-disposition", "attachment;filename=well.xls"); }
        else
        {
            Response.AddHeader("content-disposition", "attachment;filename=permit.xls");
        }
        Response.Charset = "";
        Response.ContentType = "application/vnd.ms-excel";
        using (StringWriter sw = new StringWriter())
        {
            HtmlTextWriter hw = new HtmlTextWriter(sw);
            DataGrid dg = new DataGrid();
            dg.DataSource = dt;
            dg.DataBind();
            dg.RenderControl(hw);
            Response.Output.Write(sw.ToString());
            Response.Flush();
            Response.End();
        }
    }
}
