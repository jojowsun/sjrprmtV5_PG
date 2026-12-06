<%@ Page Language="C#" CodeFile="Viewer.aspx.cs" AutoEventWireup="true" Inherits="Viewer" %>

<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en" lang="en">
<head runat="server">

    <title>St Johns River Water Management District Permit Search</title>
   
      <link rel="stylesheet" href="https://js.arcgis.com/5.0/esri/themes/light/main.css" />

<%-- <script src="https://secure.sjrwmd.com/agws10/arcgis_js_api/Library/4.20s/init.js"></script>--%>
     <script type="module" src="https://js.arcgis.com/5.0/"></script>

    <script type="text/javascript" src="calendar.js"></script>
    <link rel="stylesheet" href="scripts\StyleSheet.css" />

    <script type="text/javascript" src="scripts/JScript2.js"></script>
    <script type="text/javascript" src="scripts/JScript0.js"></script>

</head>
<body>
    <a href="#selection" name="main_content" id="main_content" class="skip-main">skip to main</a>
  
                                    
    <form id="form1" runat="server" title="Permit Map">
        <asp:ScriptManager ID="ScriptManager1" runat="server"></asp:ScriptManager>
        <div id="selection">
            <div id="loc">
                <div id="logo">

                    <%-- <img src="img/permit_header.jpg" />--%>
                </div>
                <div id="hdr"></div>
                <div id="disclm">
                    <a style="text-decoration: underline;" title="disclaimer" onclick="document.getElementById('distxt').style.display='block';">Disclaimer</a>
                </div>
                       
        
                <asp:HiddenField ID="hidc" runat="server" Value="8" />
                <asp:HiddenField ID="hidq" runat="server" />
                <asp:HiddenField ID="hidcrit" runat="server" />
                <asp:HiddenField ID="hidst" runat="server" />
        <asp:HiddenField ID="hidlst" runat="server" />
                <asp:HiddenField ID="hidwt" runat="server" />
                <asp:HiddenField ID="hidtp" runat="server" />
                <asp:HiddenField ID="hidt1" runat="server" />
                <asp:HiddenField ID="hidt2" runat="server" />

            </div>
            <div id="paramtit">
                <table class="tbl">
                    <tr>
                        <td>
                            <h1 class="tit">Permit Search</h1>
                        </td>
                        <td><a id="clp" class="clpIcon" title="close selection" onclick="javascript:closeSelection();" /><a id="exp" class="expIcon" title="expand selection" onclick="javascript: showSelection();" /></td>
                    </tr>
                </table>
                <div id="param">
                    <table>
                        <tr>
                            <td class="tit2">Step 1: Select Permit Type
                            </td>
                        </tr>
                        <tr>
                            <td class="ls">
                                <fieldset class="nobrd">
                                    <legend class="nosw">Permit Type</legend>
                                    <input type="radio" name="typeradios" id="cup" value="cup" title="cup" checked="checked" onclick="setLyr(8)" />Consumptive Use Permit
                                    <br />

                                    <input type="radio" name="typeradios" id="erp" value="erp" title="erp" onclick="setLyr(6)" />Environmental Resource Permit
                                     <br />

                                    <input type="radio" name="typeradios" id="well" value="wel" title="wel" onclick="setLyr(7)" />Water Well Construction 
                                </fieldset>
                            </td>
                        </tr>
                        <tr>
                            <td class="tit2">Step 2: Select Search Option</td>
                        </tr>
                        <tr>
                            <td>
                                <div class="ls">
                                    <select id="aoisel" onchange="populateAOI();" class="sel0" title="select AOI">
                                        <optgroup label="Search Option">
                                            <option>Search Option</option>
                                            <option value="1">Surface Water Basin</option>
                                            <option value="2">Regulatory Mitigation Basin</option>
                                            <option value="3">County</option>
                                            <option value="4">City</option>
                                            <option value="5">Section/Township/Range</option>
                                            <option value="6">Permit Number</option>
                                            <option value="7">Project Name</option>
                                            <option value="8">Applicant Name</option>
                                            <option value="9">Address</option>
                                            <option value="10">Latitude/Longitude</option>
                                            <option value="11">Map Point</option>
                                            <option value="12">Map Box</option>
                                            <option value="13">Map Area</option>
                                        </optgroup>
                                    </select>
                                </div>
                            </td>
                        </tr>
                        <tr>
                            <td>
                                <div id="aoiArea" class="ls">
                                </div>
                            </td>
                        </tr>
                        <tr>
                            <td class="tit2">Step 3: Advanced Search Option</td>
                        </tr>
                        <tr>
                            <td class="ls">
                                <span id="lblStts">Permit Status:</span>&nbsp;&nbsp;&nbsp;<select class="sel1" id="selStts" title="select status">

                                    <option value="" selected="selected">All </option>
                                    <option value="Issued">Issued</option>
                                    <option value="Pending">Pending</option>
                                    <option value="Closed">Closed</option>
                                </select>
                            </td>
                        </tr>
                        <tr>
                            <td class="ls">
                                <span id="lblIsDt">Issue Date</span>:&nbsp;From&nbsp;
                                <input type="text" id="fromD" class="sel4" title="from date" />
                                <input type="button" class="calIcon" onclick=' javascript: var cal = new calendar(document.getElementById("fromD")); cal.year_scroll = true; cal.time_comp = false; cal.popup(); ' />
                            </td>
                        </tr>
                        <tr>
                            <td class="ls">
                                &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;To&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
                                    <input type="text" id="toD" class="sel4" title="to date" />
                                    <input type="button" class="calIcon" onclick=' javascript: var cal2 = new calendar(document.getElementById("toD" )); cal2.year_scroll = true; cal2.time_comp = false; cal2.popup(); ' />
                                
                            </td>
                        </tr>
                        <tr>
                            <td>
                                <div id="divWet" class="ls0">
                                    <input type="checkbox" id="wetlnd" name="wetland" title="impacted wetland" />Impacted wetland require mitigation
                                </div>
                            </td>
                        </tr>
                        <tr>
                            <td>
                                <div class="lsc">
                                    <input type="button" id="btnSearch" class="searchIcon" onclick="javascript: search();" /> 
                                      <input type="button" id="btnClear" class="clearIcon" onclick="javascript: clearSrch();" /> 
                                    
                                </div>


                            </td>
                        </tr>

                    </table>

                </div>
            </div>
            <div id="dlA">
                <table>
                    <tr>
                        <td class="tit5"><a href="javascript:getData(3, 0, 0);" style="color: #F3F781;">DOWNLOAD ALL</a></td>
                    </tr>
                </table>
            </div>

            <arcgis-map id="map" center="-81.7, 29.13" zoom="7" hide-attribution popup-component-enabled>
                <arcgis-popup id="mapPopup" slot="popup"></arcgis-popup>
            </arcgis-map>
            <%-- hidden sketch component: used only to draw map point / box / area --%>
            <arcgis-sketch id="sketch" reference-element="map" creation-mode="single" default-graphics-layer-disabled style="display: none;"></arcgis-sketch>
            <div id="loading">
            </div>
            <div id="divZoom"><arcgis-zoom reference-element="map"></arcgis-zoom></div>
            <div id="divTogg"><arcgis-basemap-toggle reference-element="map" next-basemap="hybrid"></arcgis-basemap-toggle></div>
            <div id="divHide">
                <%--<asp:ImageButton ID="btnDownload" runat="server" ToolTip="Download"
                    ImageUrl="img/btn_download.png" OnClick="imgExcel_Click" />--%>
                <input type="button" id="btnDownload" title="Download" class="dlIcon" onclick="dlclick();" /> 
               <input type="button" id="btnDownload2" title="Download KMZ" class="dlkIcon" onclick="getshape();" />  
                <asp:UpdatePanel ID="UpdatePanel3" runat="server">
                    <ContentTemplate>
                       <asp:LinkButton runat="server" ID="imgResult" CssClass="hideIcon" OnClientClick="hideRes();" />
                    </ContentTemplate>
                </asp:UpdatePanel>
            </div>
            <div id="divShow">
                <asp:UpdatePanel ID="UpdatePanel4" runat="server">
                    <ContentTemplate>
                        <asp:LinkButton runat="server" ID="imgShow" CssClass="showIcon" title="Click to show results." OnClientClick="showRes();" />
                    </ContentTemplate>
                </asp:UpdatePanel>
            </div>
            <div id="divBottom">
                <div id='dTest'>
                    <div class="nosw">
                        <asp:UpdatePanel ID="UpdatePanel2" runat="server">
                            <ContentTemplate>
                                <asp:Button ID="btn1" runat="server" Text="Button" OnClick="btn1_Click" />
                                
                            </ContentTemplate>
                           
                        </asp:UpdatePanel>
                         <asp:Button ID="btn2" runat="server" Text="Button" OnClick="imgExcel_Click" />
                    </div>
                    <asp:UpdatePanel ID="UpdatePanel1" runat="server" UpdateMode="Conditional">
                        <ContentTemplate>
                            <asp:Repeater ID="GridView1" runat="server" OnLoad="GridView1_DataBound">
                                <HeaderTemplate>
                                    <table class="lst" id="gv1">
                                        <tr>
                                            <td class="ts3"></td>
                                            <td class="ts3"></td>
                                            <td class="ts3"><strong>Permit No</strong></td>
                                             <td class="ts3"><strong>Sequence</strong></td>
                                            <td class="ts3"><strong>Project Name</strong></td>
                                            <td class="ts3"><strong>Applicant</strong></td>
                                              <td class="ts3"><strong>Mailing Address</strong></td>
                                            <td class="ts3"><strong>City</strong></td>
                                            <td class="ts3"><strong>Zip</strong></td>
                                            <td class="ts3"><strong>Received Date</strong></td>
                                            <td class="ts3"><strong>Issue Date</strong></td>
                                            <td class="ts3"><strong>Expiration Date</strong></td>
                                            <td class="ts3"><strong>Permit Status</strong></td>
                                            <td class="ts3"><strong>Project Acreage</strong></td>
                       <td class="ts3"><strong>Total Number of Wells</strong></td>
                           <td class="ts3"><strong>Total Number of Pumps</strong></td>
                              <td class="ts3"><strong>Cur Year Water Alloc.(MGY)</strong></td>
                                  <td class="ts3"><strong>Allocation Sources</strong></td>

                                        </tr>
                                </HeaderTemplate>
                                <ItemTemplate>
                                    <tr onclick="hr(1, this.rowIndex);">

                                        <td class="ts">
                                            <a title='<%# "map-"+ Eval("Permit No")+"-"+ Eval("Sequence No")  %>' onclick='<%#String.Format("return zoomTo({0}, {1})", Eval("Permit No"),Eval("Sequence No")) %>'>Zoom&nbsp;Map</a></td>
                                      
                                        <td class="ts">
                                           <a title='<%# "document-"+ Eval("Permit No")+"-"+ Eval("Sequence No")  %>' onclick='<%#String.Format("return doclink({0}, {1})", Eval("Permit No"),Eval("Sequence No")) %>'>Document</a>
                                        </td>
                                        <td class="ts">
                                         <a title='<%# "project-"+ Eval("Permit No")+"-"+ Eval("Sequence No")  %>' onclick='<%#String.Format("return doclinkp({0})", Eval("Permit No")) %>'><asp:Label ID="Label57" runat="server" Text='<%# Eval("Permit No") %>' /></a></td>
                                        <td class="ts">
                                            <asp:Label ID="lblProj" runat="server" Text='<%# Eval("Sequence No") %>' /></td>
                                        <td class="ts">
                                            <asp:Label ID="Label63" runat="server" Text='<%# Eval("Project Name") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label187" runat="server" Text='<%# Eval("Applicant") %>' /></td>
                                        <td class="ts">
                                            <asp:Label ID="lblTp" runat="server" Text='<%# Eval("Mailing Address") %>' /></td>
                                        <td class="ts">
                                            <asp:Label ID="Label64" runat="server" Text='<%# Eval("City") %>' /></td>
                                        <td class="ts">
                                            <asp:Label ID="Label65" runat="server" Text='<%# Eval("Zip") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label1" runat="server" Text='<%# Eval("Received Date") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label2" runat="server" Text='<%# Eval("Issue Date") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label3" runat="server" Text='<%# Eval("Expiration Date") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label4" runat="server" Text='<%# Eval("Permit Status") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label5" runat="server" Text='<%# Eval("Project Acreage") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label6" runat="server" Text='<%# Eval("Total Number of Wells") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label7" runat="server" Text='<%# Eval("Total Number of Pumps") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label8" runat="server" Text='<%# Eval("Cur Year Water Alloc MGY") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label9" runat="server" Text='<%# Eval("Allocation Sources") %>' /></td>
                                    </tr>
                                </ItemTemplate>
                                <FooterTemplate>
                                    </table>
                                </FooterTemplate>
                            </asp:Repeater>
                                  <asp:Repeater ID="GridView2" runat="server" OnLoad="GridView1_DataBound">
                                <HeaderTemplate>
                                    <table class="lst" id="gv2">
                                        <tr>
                                            <td class="ts3"></td>
                                            <td class="ts3"></td>
                                            <td class="ts3"><strong>Permit No</strong></td>
                                             <td class="ts3"><strong>Sequence</strong></td>
                                            <td class="ts3"><strong>Project Name</strong></td>
                                            <td class="ts3"><strong>Applicant</strong></td>
                                              <td class="ts3"><strong>Mailing Address</strong></td>
                                            <td class="ts3"><strong>City</strong></td>
                                            <td class="ts3"><strong>Zip</strong></td>
                                            <td class="ts3"><strong>Received Date</strong></td>
                                            <td class="ts3"><strong>Issue Date</strong></td>
                                            <td class="ts3"><strong>Expiration Date</strong></td>
                                            <td class="ts3"><strong>Permit Status</strong></td>
                                            <td class="ts3"><strong>Project Acreage</strong></td>
                      <td class="ts3"><strong>Imp. Wetlnd Req. Mitigation</strong></td>
                            <%--<td class="ts3">Total Number of Pumps</strong></td>
                              <td class="ts3">Cur Year Water Alloc.(MGY)</strong></td>
                                  <td class="ts3">Allocation Sources</strong></td>--%>

                                        </tr>
                                </HeaderTemplate>
                                <ItemTemplate>
                                    <tr  onclick="hr(2, this.rowIndex);">

                                        <td class="ts">
                                       <%--     <a title='<%# "map-"+ Eval("Permit No")+"-"+ Eval("Sequence No")  %>' onclick='<%#String.Format("return zoomTo({0}, {1})", Eval("Permit No"),Eval("Sequence No")) %>'>Zoom to map</a></td>
                                       --%>    <a title='<%# "map-"+ Eval("Permit No")+"-"+ Eval("Sequence No")  %>' onclick='<%#String.Format("return zoomTo({0}, {1})", Eval("Permit No"),Eval("Sequence No")) %>'>Zoom&nbsp;Map</a></td>
                                       
                                        <td class="ts">
                                           <a title='<%# "document-"+ Eval("Permit No")+"-"+ Eval("Sequence No")  %>' onclick='<%#String.Format("return doclink({0}, {1})", Eval("Permit No"),Eval("Sequence No")) %>'>Document</a>
                                        </td>
                                        <td class="ts">
                                           <%-- <asp:Label ID="Label57" runat="server" Text='<%# Eval("Permit No") %>' /></td>--%>
<a title='<%# "project-"+ Eval("Permit No")+"-"+ Eval("Sequence No")  %>' onclick='<%#String.Format("return doclinkp({0})", Eval("Permit No")) %>'><asp:Label ID="Label57" runat="server" Text='<%# Eval("Permit No") %>' /></a></td>
                                        <td class="ts">
                                            <asp:Label ID="lblProj" runat="server" Text='<%# Eval("Sequence No") %>' /></td>
                                        <td class="ts">
                                            <asp:Label ID="Label63" runat="server" Text='<%# Eval("Project Name") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label187" runat="server" Text='<%# Eval("Applicant") %>' /></td>
                                        <td class="ts">
                                            <asp:Label ID="lblTp" runat="server" Text='<%# Eval("Mailing Address") %>' /></td>
                                        <td class="ts">
                                            <asp:Label ID="Label64" runat="server" Text='<%# Eval("City") %>' /></td>
                                        <td class="ts">
                                            <asp:Label ID="Label65" runat="server" Text='<%# Eval("Zip") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label1" runat="server" Text='<%# Eval("Received Date") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label2" runat="server" Text='<%# Eval("Issue Date") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label3" runat="server" Text='<%# Eval("Expiration Date") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label4" runat="server" Text='<%# Eval("Permit Status") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label5" runat="server" Text='<%# Eval("Project Acreage") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label6" runat="server" Text='<%# Eval("Imp Wetlnd Req Mitigation") %>' /></td>
                                        <%-- <td class="ts">
                                            <asp:Label ID="Label7" runat="server" Text='<%# Eval("Total Number of Pumps") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label8" runat="server" Text='<%# Eval("Cur Year Water Alloc MGY") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label9" runat="server" Text='<%# Eval("Allocation Sources") %>' /></td>--%>
                                    </tr>
                                </ItemTemplate>
                                <FooterTemplate>
                                    </table>
                                </FooterTemplate>
                            </asp:Repeater>
                                  <asp:Repeater ID="GridView3" runat="server" OnLoad="GridView1_DataBound">
                                <HeaderTemplate>
                                    <table class="lst" id="gv3">
                                        <tr>
                                            <td class="ts3"></td>
                                            <td class="ts3"></td>
                                            <td class="ts3"><strong>Item# </strong></td>
                                             <td class="ts3"><strong>FL Well ID</strong></td>
                                             <td class="ts3"><strong>Permit#</strong></td>
                                            <td class="ts3"><strong>Latitude</strong></td>
                                            <td class="ts3"><strong>Longitude</strong></td>
                                              <td class="ts3"><strong>Casing Dia.</strong></td>
                                            <td class="ts3"><strong>Casing Depth</strong></td>
                                            <td class="ts3"><strong>Total Depth</strong></td>
                                            <td class="ts3"><strong>Comp. Date</strong></td>
                                            <td class="ts3"><strong>Usage</strong></td>
                                            <td class="ts3"><strong>Address</strong></td>
                                            <td class="ts3"><strong>Owner</strong></td>
                                            <td class="ts3"><strong>Contactor</strong></td>
                                                <td class="ts3"><strong>License</strong>
                                            </td>
                                                <td class="ts3"><strong>Driller</strong></td>
                    
                            <%--<td class="ts3">Total Number of Pumps</strong></td>
                              <td class="ts3">Cur Year Water Alloc.(MGY)</strong></td>
                                  <td class="ts3">Allocation Sources</strong></td>--%>

                                        </tr>
                                </HeaderTemplate>
                                <ItemTemplate>
                                    <tr  onclick="hr(3, this.rowIndex);">

                                        <td class="ts">
                                       <%--     <a title='<%# "map-"+ Eval("Permit No")+"-"+ Eval("Sequence No")  %>' onclick='<%#String.Format("return zoomTo({0}, {1})", Eval("Permit No"),Eval("Sequence No")) %>'>Zoom to map</a></td>
                                       --%>    <a title='<%# "map-"+ Eval("wcr")  %>' onclick='<%#String.Format("return zoomTo2({0})", Eval("wcr")) %>'>Zoom&nbsp;Map</a></td>
                                       
                                        <td class="ts">
                                           <asp:HyperLink ID="HyperLink1" title='<%# "doc-"+ Eval("wcr")  %>' runat="server" NavigateUrl='<%# Eval("Link") %>'
                    Text="WCR" />
                                        </td>
                                        <td class="ts">
                                            <asp:Label ID="Label57" runat="server" Text='<%# Eval("WCR") %>' /></td>

                                        <td class="ts">
                                            <asp:Label ID="lblProj" runat="server" Text='<%# Eval("FLWELLID") %>' /></td>
                                           <td class="ts">
                                           <%-- <asp:Label ID="Label11" runat="server" Text='<%# Eval("offcl_prmt_id") %>' /></td>--%>
                                               <a title='<%# "project-"+ Eval("offcl_prmt_id")   %>' onclick='<%#String.Format("return doclinkp({0})", Eval("offcl_prmt_id")) %>'><asp:Label ID="Label11" CssClass="lk" runat="server" Text='<%# Eval("prmtno") %>' /></a></td>
                                        <td class="ts">
                                            <asp:Label ID="Label63" runat="server" Text='<%# Eval("LAT_NO") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label187" runat="server" Text='<%# Eval("LONG_NO") %>' /></td>
                                        <td class="ts">
                                            <asp:Label ID="lblTp" runat="server" Text='<%# Eval("CASINGDIA") %>' /></td>
                                        <td class="ts">
                                            <asp:Label ID="Label64" runat="server" Text='<%# Eval("CASINGDPTH") %>' /></td>
                                        <td class="ts">
                                            <asp:Label ID="Label65" runat="server" Text='<%# Eval("TOTDPTH") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label1" runat="server" Text='<%# Eval("CMP_DT", "{0:d}") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label2" runat="server" Text='<%# Eval("USETP") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label3" runat="server" Text='<%# Eval("ADDR") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label4" runat="server" Text='<%# Eval("OWNER") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label5" runat="server" Text='<%# Eval("CNTRCT") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label6" runat="server" Text='<%# Eval("LICNO") %>' /></td>
                                          <td class="ts">
                                            <asp:Label ID="Label10" runat="server" Text='<%# Eval("DRILLER") %>' /></td>
                                        <%-- <td class="ts">
                                            <asp:Label ID="Label7" runat="server" Text='<%# Eval("Total Number of Pumps") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label8" runat="server" Text='<%# Eval("Cur Year Water Alloc MGY") %>' /></td>
                                         <td class="ts">
                                            <asp:Label ID="Label9" runat="server" Text='<%# Eval("Allocation Sources") %>' /></td>--%>
                                    </tr>
                                </ItemTemplate>
                                <FooterTemplate>
                                    </table>
                                </FooterTemplate>
                            </asp:Repeater>
                      <%--      <asp:GridView ID="GridView1" runat="server" 
                                AutoGenerateColumns="true" summary="search results"
                                CssClass="lst" OnDataBound="GridView1_DataBound" >
                                <EmptyDataTemplate>
                                    No permit found.
                                </EmptyDataTemplate>
                                <EmptyDataRowStyle ForeColor="Red" />
                              <AlternatingRowStyle BackColor="#F4F4F4" />
                                <HeaderStyle CssClass="thbk" />
                              <RowStyle BackColor="White" />
                                <Columns>
                                    <asp:TemplateField ItemStyle-Width="80px">
                                        <ItemTemplate>
                                             <a title='<%# "map-"+ Eval("Permit No")+"-"+ Eval("Sequence No")  %>' onclick='<%#String.Format("return zoomTo({0}, {1})", Eval("Permit No"),Eval("Sequence No")) %>'>Zoom to map</a>
                                        </ItemTemplate>
                                    </asp:TemplateField>
                                    <asp:TemplateField ItemStyle-Width="80px">
                                        <ItemTemplate>
                                           <a title='<%# "document-"+ Eval("Permit No")+"-"+ Eval("Sequence No")  %>' onclick='<%#String.Format("return doclink({0}, {1})", Eval("Permit No"),Eval("Sequence No")) %>'>Zoom to map</a>

                                        </ItemTemplate>
                                    </asp:TemplateField>
                                </Columns>
                            </asp:GridView>--%>

                        </ContentTemplate>
                    </asp:UpdatePanel>
                </div>
            </div>
        </div>
        <div id="distxt">

            <p><strong>Disclaimer:</strong></p>
            <p>
                The St.Johns River Water Management District of Florida prepares and uses this information for its own purposes and this information may not be suitable for other purposes.
        This information is provided as is. Further documentation of this data can be obtained by contacting  St.Johns River Water Management District, Bureau of Regulatory Support,
        P.O.Box 1429, Palatka, FL 32178-1429. Tel: (386) 329-4176.
            </p>
            <p class="dis"><a title="close disclaimer" onclick="javascript:document.getElementById('distxt').style.display='none';">Close Disclaimer</a></p>

        </div>
    </form>
</body>
</html>

