var nlyr;
// Search criteria sent to the server (hidden field "hidcrit") as JSON values only - never SQL.
// The server (Viewer.aspx.cs) validates them and builds a parameterized query.
// "hidq" is still used, but only as the where clause for the ArcGIS map layers.
//   { type: "basin" | "regbasin" | "county" | "city", value: "..." }
//   { type: "ids", ids: [1, 2, 3] }                       (permit ids, or WCR numbers for wells)
//   { type: "permits", permits: [{ id: 1, seq: 2 }, ...] }
//   { type: "permitpairs", ids: [1, 3], seqs: [2, 1] }   (permit 1-2 and 3-1; CUP/ERP area search from the map service)
//   { type: "project" | "applicant", value: "..." }
//   { type: "license", value: 123 }
function setCrit(crit) {
    document.getElementById('hidcrit').value = crit ? JSON.stringify(crit) : "";
}
// Escape a value for use inside a quoted ArcGIS where clause.
function sqlText(s) {
    return String(s).replace(/'/g, "''");
}
// Convert the "1,2,3" id list built by the map searches into numbers.
function idList(sid) {
    return sid.split(",").map(function (x) { return parseInt(x, 10); }).filter(function (x) { return !isNaN(x); });
}
// ArcGIS Maps SDK for JavaScript 5.x
// The 5.x CDN is loaded with <script type="module" src="https://js.arcgis.com/5.0/">, which runs
// before DOMContentLoaded, so $arcgis is available once the DOM is ready.
(function () {
    function start() {
        if (typeof $arcgis === "undefined") {
            console.error("ArcGIS Maps SDK for JavaScript 5.x is not loaded.");
            return;
        }
        initMap().catch(function (err) {
            console.error("Map initialization failed", err);
        });
    }
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }
})();

async function initMap() {
    const [
        Map, FeatureLayer, MapImageLayer, geodeticAreaOperator,
        Graphic, Circle, Extent, Point, GraphicsLayer, Query, locator, esriRequest, esriConfig
    ] = await $arcgis.import([
        "@arcgis/core/Map.js",
        "@arcgis/core/layers/FeatureLayer.js",
        "@arcgis/core/layers/MapImageLayer.js",
        "@arcgis/core/geometry/operators/geodeticAreaOperator.js",
        "@arcgis/core/Graphic.js",
        "@arcgis/core/geometry/Circle.js",
        "@arcgis/core/geometry/Extent.js",
        "@arcgis/core/geometry/Point.js",
        "@arcgis/core/layers/GraphicsLayer.js",
        "@arcgis/core/rest/support/Query.js",
        "@arcgis/core/rest/locator.js",
        "@arcgis/core/request.js",
        "@arcgis/core/config.js"
    ]);
        var map;
        var view;
        var layer;
        var selLayer;
        var tempGraphicsLayer;
        var geocodeUrl = "https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer";
        esriConfig.request.proxyUrl = "/proxy/proxy.ashx";
        //esriConfig.request.trustedServers.push("https://permitting.sjrwmd.com");
        //urlUtils.addProxyRule({ proxyUrl: "./proxy/proxy.ashx", urlPrefix: "https://permitting.sjrwmd.com" });
        // geodetic operators must be loaded before execute() is called
        await geodeticAreaOperator.load();

        // 5.x map components declared in the page (default.aspx / Viewer.aspx):
        //   <arcgis-map id="map">            - replaces MapView; "view" below is this element
        //   <arcgis-popup id="mapPopup">     - popup component in the map's "popup" slot
        //   <arcgis-zoom>, <arcgis-basemap-toggle> - linked with reference-element="map"
        //   <arcgis-sketch id="sketch">      - hidden; used only to draw point/box/area
        var mapEl = document.getElementById("map");
        var popupEl = document.getElementById("mapPopup");
        var sketchEl = document.getElementById("sketch");
        await Promise.all([
            customElements.whenDefined("arcgis-map"),
            customElements.whenDefined("arcgis-popup"),
            customElements.whenDefined("arcgis-sketch")
        ]);
        await Promise.all([mapEl.componentOnReady(), popupEl.componentOnReady(), sketchEl.componentOnReady()]);
        // keep the popup floating (same as the old dockOptions on the view popup)
        popupEl.dockEnabled = false;
        popupEl.dockOptions = {
            buttonEnabled: false,
            breakpoint: false
        };

        // Drawing with the sketch component. Only one drawing callback is active at a time.
        var onSketchCreate = null;
        sketchEl.addEventListener("arcgisCreate", function (e) {
            var evt = e.detail;
            if (evt && evt.state === "complete" && onSketchCreate) {
                var cb = onSketchCreate;
                onSketchCreate = null;
                cb(evt);
            }
        });
        function startSketch(tool, symbols, callback) {
            sketchEl.cancel();
            sketchEl.layer = tempGraphicsLayer;
            if (symbols.pointSymbol) sketchEl.pointSymbol = symbols.pointSymbol;
            if (symbols.polylineSymbol) sketchEl.polylineSymbol = symbols.polylineSymbol;
            if (symbols.polygonSymbol) sketchEl.polygonSymbol = symbols.polygonSymbol;
            onSketchCreate = callback;
            sketchEl.create(tool);
        }
        var popupTemplate = {
            title: "Permit No {OFFCL_PRMT_ID} - {SEQ_NO}",
            content: "Project: {PRMT_PROJ_NM}<br/>Application No:{DTL_APP_NO}<br/>Applicant:{APPLICANT}<br/>Status: {PRMT_STTS}<br/>Issue Date:{PRMT_DECISION_DT}<br/>Expiration date:{PRMT_EXPIR_DT}<br/>Rule Type:{RULE_TYPE_DESC}<br/>Link to Documents:  <a href='{LINK}' target='_blank'>Document</a>"
        };
        var popupTemplateW = {
            title: "Well {WCR}",
            content: "Latitude: {LAT_NO}<br/>Longitude:{LONG_NO}<br/>Casing Diameter: {CASINGDIA}<br/>Casing Depth:{CASINGDPTH}<br/>Total Depth:{TOTDPTH}<br/>Completion Date:{CMP_DT}<br/>Contractor:{CNTRCT}<br/>License No:{LICNO}<br/>Link to Well Completion Report:  <a href='{LINK}' target='_blank'>WCR</a>"
        };
        //layer.outFields = ["SHAPE", "WCR", "CASINGDIA", "CASINGDPTH", "TOTDPTH", "LAT_NO", "LONG_NO", "CMP_DT", "CNTRCT", "ADDR", "CNTRCT", "LICNO", "LINK", "DTL_APP_NO"]
        var str = "";
        var featureLayer = new FeatureLayer({
            url: "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/0"
        });
        var featureLayer2 = new FeatureLayer({
            url: "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/cfwi/MapServer/0"
        });
        var msymbol = {
            type: "simple-marker",  // autocasts as new SimpleMarkerSymbol()
            style: "square",
            color: "blue",
            size: "8px",  // pixels
            outline: {  // autocasts as new SimpleLineSymbol()
                color: [255, 255, 0],
                width: 3  // points
            }
        };
        var symbol = {
            type: "simple-fill",
            color: "rgba(138,43,226, 0.0)",
            style: "solid",
            outline: {
                color: "red",
                width: 2
            }
        };
        var maplayer = new MapImageLayer({
            url: "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtbnd/MapServer/",
            sublayers: [
                {
                    id: 2,
                    visible: false
                },
                {
                    id: 1,
                    visible: false
                },
                {
                    id: 0,
                    visible: false
                }
            ]
        });
        var s = window.location.search.substring(1);
        var paras = s.split("=");

        if (paras.length > 1) {

            var ids = paras[1].split('-');
            if (ids.length > 1) {

                if (erpnum.indexOf(ids[0]) >= 0) {
                    nlyr = 6;

                    document.getElementById('erp').checked = true;
                    document.getElementById('cup').checked = false;
                    document.getElementById('divWet').style.display = "block";

                } else {
                    nlyr = 8;

                    document.getElementById('erp').checked = false;
                    document.getElementById('cup').checked = true;
                    document.getElementById('divWet').style.display = "none";

                }
                document.getElementById('hidc').value = nlyr;
                document.getElementById('hidlst').value = "";
                document.getElementById('fromD').value = "";
                document.getElementById('toD').value = "";
                document.getElementById("hidt1").value = "";
                document.getElementById("hidt2").value = "";
                document.getElementById('aoiArea').innerHTML = "";
                document.getElementById('aoiArea').style.display = "none";
                document.getElementById('divBottom').style.display = "none";
                document.getElementById('divHide').style.display = "none";
                document.getElementById('divShow').style.display = "none";
                document.getElementById('aoisel').selectedIndex = -1;
                document.getElementById('selStts').selectedIndex = -1;
                var id = parseInt(ids[1]);

                if (id) {
                    var urlSeq = null;
                    if (ids.length > 2) {
                        var seq = parseInt(ids[2]);
                        if (seq) {
                            urlSeq = seq;
                            str = "offcl_prmt_id= " + id + " and seq_no = " + seq;
                        } else {
                            str = "offcl_prmt_id= " + id;
                        }
                    } else {
                        str = "offcl_prmt_id= " + id
                    }
                    flg = true;
                    document.getElementById("hidtp").value = 7;

                    document.getElementById("hidq").value = str;
                    setCrit({ type: "permits", permits: [{ id: id, seq: urlSeq }] });
                    document.getElementById("hidlst").value = str;
                }
            }
        }
        if (str !== "") {
            var f1 = new FeatureLayer({ url: "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/" + nlyr });
            var query1 = new Query();
            query1.outFields = ["SHAPE", "offcl_prmt_id"];
            query1.where = str;
            var sid = ",";
            f1.queryFeatures(query1).then(function (results) {
                map = new Map({
                    basemap: "streets-vector"
                });

                view = mapEl;
                view.map = map;
                map.add(featureLayer);
                map.add(featureLayer2);

                layer = new FeatureLayer({
                    url: "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/" + nlyr
                });
                layer.outFields = ["SHAPE", "OBJECTID", "OFFCL_PRMT_ID", "SEQ_NO", "PRMT_PROJ_NM", "APPLICANT", "PRMT_EXPIR_DT", "PRMT_DECISION_DT", "RULE_TYPE_DESC", "PRMT_STTS", "LINK", "DTL_APP_NO"];

                layer.popupTemplate = popupTemplate;
                tempGraphicsLayer = new GraphicsLayer();
                map.add(layer);
                map.add(maplayer);
                map.add(tempGraphicsLayer);
                selLayer = new GraphicsLayer();
                map.add(selLayer);
                var extent;
                var cnt = 0;
                for (var i = 0; i < results.features.length; i++) {
                    var gra = results.features[i];
                    var psymbol = {
                        type: "simple-fill",
                        color: "rgba(138,43,226, 0.0)",
                        style: "solid",
                        outline: {
                            color: "red",
                            width: 2
                        }
                    };
                    tempGraphicsLayer.add(new Graphic({ geometry: gra.geometry, symbol: psymbol }));
                    if (cnt == 0) {
                        extent = gra.geometry.extent;
                    } else {
                        extent = extent.union(gra.geometry.extent);
                    }
                    var n = results.features[i].attributes.OFFCL_PRMT_ID;
                    if (sid.indexOf(',' + n + ',') < 0) {
                        sid += n + ",";
                    }
                    cnt++;
                }
                if (sid.length > 2) {
                    view.extent = extent.expand(2);
                    getData();
                } else {
                    view.extent = new Extent({
                        xmin: -82.54,
                        ymin: 26.888,
                        xmax: -81.35,
                        ymax: 31.386,
                        spatialReference: {
                            wkid: 4326
                        }
                    });
                    document.getElementById('hidq').value = ""; setCrit(null);
                    document.getElementById('hidc').value = "";
                    alert("Permit/sequence is not mapped.");

                }
            });

        } else {
            map = new Map({
                basemap: "streets-vector"
            });

            // center/zoom are set on <arcgis-map> in the page
            view = mapEl;
            view.map = map;
            map.add(featureLayer);
            map.add(featureLayer2);
            nlyr = 8;
            layer = new FeatureLayer({
                url: "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/" + nlyr
            });
            layer.outFields = ["SHAPE", "OBJECTID", "OFFCL_PRMT_ID", "SEQ_NO", "APPLICANT", "PRMT_EXPIR_DT", "PRMT_DECISION_DT", "PRMT_PROJ_NM", "RULE_TYPE_DESC", "PRMT_STTS", "LINK", "DTL_APP_NO"];
            layer.popupTemplate = popupTemplate;
            tempGraphicsLayer = new GraphicsLayer();
            document.getElementById('hidlst').value = "";
            map.add(layer);
            map.add(maplayer);

            map.add(tempGraphicsLayer);
            selLayer = new GraphicsLayer();
            map.add(selLayer);
        }

        formatLink = function (value, key, data) {
            if (value) {
                return ("<a href='" + value + "' target='_blank'>Documents</a>");
            } else {
                return null;
            }
        }
        formatLink2 = function (value, key, data) {
            if (value) {
                return ("<a href='" + value + "' target='_blank'>WCR</a>");
            } else {
                return null;
            }
        }
        // Area-of-interest search for CUP (layer 8) and ERP (layer 6) permits: the map service finds the
        // permits that intersect the selected basin / regulatory basin / county / city (layers 1-4),
        // so the server only has to look up those permit number/sequence pairs.
        var permitSvc = "https://gisstage02.sjrwmd.com/arcgis/rest/services/SVC/prmtsjr/MapServer/";
        var aoiPermitToken = 0;   // ignores a slow answer after the user picked another area or permit type

        // Promise of unique { ids: [offcl_prmt_id...], seqs: [seq_no...] } (same order) for the permits
        // of layer permitLayerId that intersect the given area geometries.
        function queryPermitsInGeometries(geometries, permitLayerId) {
            var permitLayer = new FeatureLayer({ url: permitSvc + permitLayerId });
            return Promise.all(geometries.map(function (g) {
                var q = new Query();
                q.geometry = g;
                q.spatialRelationship = "intersects";
                return permitLayer.queryObjectIds(q);   // all ids, not capped by maxRecordCount
            })).then(function (idLists) {
                var seen = {}, oids = [];
                idLists.forEach(function (list) {
                    (list || []).forEach(function (oid) {
                        if (!seen[oid]) { seen[oid] = true; oids.push(oid); }
                    });
                });
                var batches = [];
                for (var i = 0; i < oids.length; i += 500) {
                    var q = new Query();
                    q.objectIds = oids.slice(i, i + 500);
                    q.outFields = ["offcl_prmt_id", "seq_no"];
                    q.returnGeometry = false;
                    batches.push(permitLayer.queryFeatures(q));
                }
                return Promise.all(batches);
            }).then(function (results) {
                var seen = {}, out = { ids: [], seqs: [] };
                results.forEach(function (r) {
                    r.features.forEach(function (f) {
                        var a = f.attributes;
                        // field names may come back in upper or lower case
                        var id = parseInt(a.offcl_prmt_id != null ? a.offcl_prmt_id : a.OFFCL_PRMT_ID, 10);
                        var seq = parseInt(a.seq_no != null ? a.seq_no : a.SEQ_NO, 10);
                        if (isNaN(id) || isNaN(seq)) return;
                        var key = id + "-" + seq;
                        if (!seen[key]) { seen[key] = true; out.ids.push(id); out.seqs.push(seq); }
                    });
                });
                return out;
            });
        }

        // Sets the search criteria once the permits in the area(s) are known.
        // Until then hidq/hidcrit stay empty, so Search asks the user to wait/select.
        function loadAoiPermits(aoiFeatures, where, permitLayerId) {
            var token = ++aoiPermitToken;
            document.body.style.cursor = "wait";
            queryPermitsInGeometries(aoiFeatures.map(function (f) { return f.geometry; }), permitLayerId).then(function (p) {
                if (token !== aoiPermitToken) return;
                document.body.style.cursor = "";
                if (p.ids.length === 0) {
                    alert("No permit found in the area of interest.");
                    return;
                }
                document.getElementById('hidq').value = where;
                setCrit({ type: "permitpairs", ids: p.ids, seqs: p.seqs });
            }, function (err) {
                if (token !== aoiPermitToken) return;
                document.body.style.cursor = "";
                console.error("Area permit query failed", err);
                alert("Could not find the permits in the area: " + (err && err.message ? err.message : err));
            });
        }

        // Cancels a pending area permit lookup (new area or permit type selected).
        function cancelAoiPermits() {
            aoiPermitToken++;
            document.body.style.cursor = "";
        }

        selectAOI = function (n) {
            cancelAoiPermits();
            document.getElementById('divBottom').style.display = "none";
            tempGraphicsLayer.removeAll();
            maplayer.findSublayerById(1).visible = false;
            maplayer.findSublayerById(0).visible = false;
            selLayer.removeAll();
            document.getElementById('hidq').value = ""; setCrit(null);
            document.getElementById('hidlst').value = "";
            var str = "";
            var surl = "";
            var crit = null;
            var adVal = "";
            if (n < 5) {
                adVal = document.getElementById("ad").options[document.getElementById("ad").selectedIndex].value;
            }
            switch (n) {
                case 1:
                    surl = "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/" + n
                    str = "MAJORBASINNAME like '%" + sqlText(adVal) + "%'";
                    crit = { type: "basin", value: adVal };
                    break;
                case 2:
                    surl = "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/" + n
                    var s9 = adVal;
                    if (s9.length > 0) {
                        var regId = parseInt(s9, 10);
                        if (!isNaN(regId)) {
                            if (regId < 0) {
                                str = "NEST_ID=" + (-regId);
                            } else {
                                str = "REG_ID=" + regId;
                            }
                            crit = { type: "regbasin", value: regId };
                        }
                    }
                    break;
                case 3:
                    surl = "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/" + n
                    str = "COUNTY like '%" + sqlText(adVal) + "%'";
                    crit = { type: "county", value: adVal };
                    break;
                case 4:
                    surl = "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/" + n
                    str = "NAME like '%" + sqlText(adVal) + "%'";
                    crit = { type: "city", value: adVal };
                    break;
                case 5:
                    var sec = document.getElementById("sec").value;
                    var twn = document.getElementById("twn").value;
                    var rng = document.getElementById("rng").value;
                    if (parseInt(sec) && parseInt(twn) && parseInt(rng)) {
                        surl = "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/" + n
                        str = "SEC=" + document.getElementById("sec").value + " and TWN=" + document.getElementById("twn").value + " and RNG=" + document.getElementById("rng").value;

                    } else {
                        alert("Please enter numberic Section/Township/Range.");
                        return;
                    }
                    break;

            }
            if (surl !== "" && str !== "") {
                if (n < 5) {
                    // CUP/ERP permits in a basin, regulatory basin, county or city: criteria are set by
                    // loadAoiPermits once the map service has found the permits (wells keep the server search)
                    var permitLayerId = Number(nlyr);
                    var aoiViaMap = (permitLayerId === 8 || permitLayerId === 6);
                    var aoiWhere = str;
                    if (!aoiViaMap) {
                        document.getElementById('hidq').value = str;
                        setCrit(crit);
                    }
                    var f1 = new FeatureLayer({ url: surl });
                    var query1 = new Query();
                    query1.outFields = ["SHAPE"];

                    query1.where = str;
                    f1.queryFeatures(query1).then(function (results) {
                        if (results.features.length ==0) {
                            alert('No AOI found');
                            if(document.getElementById('sec'))
                            document.getElementById('sec').value = '';
                            document.getElementById('twn').value = '';
                            document.getElementById('rng').value = '';
                            document.getElementById('hidq').value = ""; setCrit(null);
                      
                        } else if (results.features.length == 1) {
                            var gra = results.features[0];
                            view.extent = gra.geometry.extent.expand(1.5);
                            var psymbol = {
                                type: "simple-fill",
                                color: "rgba(138,43,226, 0.0)",
                                style: "solid",
                                outline: {
                                    color: "red",
                                    width: 2
                                }
                            };
                            tempGraphicsLayer.add(new Graphic({ geometry: gra.geometry, symbol: psymbol }));
                        } else {
                            var extent;
                            for (var i = 0; i < results.features.length; i++) {
                                var n = results.features[i];
                                var psym = {
                                    type: "simple-fill",
                                    color: "rgba(138,43,226, 0.0)",
                                    style: "solid",
                                    outline: {
                                        color: "red",
                                        width: 2
                                    }
                                };
                                /* if (i == 0) {
                                     xmin = n.geometry.extent.xmin;
                                     xmax = n.geometry.extent.xmax;
                                     ymin = n.geometry.extent.ymin;
 
                                     ymax = n.geometry.extent.ymax;
 
 
                                 } else {
                                     if (xmin > n.geometry.extent.xmin) xmin = n.geometry.extent.xmin;
                                     if (xmax < n.geometry.extent.xmax) xmax = n.geometry.extent.xmax;
                                     if (ymin > n.geometry.extent.ymin) ymin = n.geometry.extent.ymin;
                                     if (ymax < n.geometry.extent.ymax) ymax= n.geometry.extent.ymax;
                                 }*/
                                if (i == 0) {
                                    extent = n.geometry.extent;
                                } else {
                                    extent = extent.union(n.geometry.extent);
                                }
                                tempGraphicsLayer.add(new Graphic({ geometry: n.geometry, symbol: psym }));
                            }
                            view.extent = extent.expand(1.5);
                        }
                        if (aoiViaMap && results.features.length > 0) {
                            loadAoiPermits(results.features, aoiWhere, permitLayerId);
                        }
                    });
                } else if (n == 5) {
                    var f1 = new FeatureLayer({ url: surl });
                    var query1 = new Query();
                    query1.outFields = ["SHAPE"];

                    query1.where = str;
                    f1.queryFeatures(query1).then(function (results) {
                        if (results.features.length == 0) {
                            alert('No AOI found');
                            if (document.getElementById('sec'))
                                document.getElementById('sec').value = '';
                            document.getElementById('twn').value = '';
                            document.getElementById('rng').value = '';
                            document.getElementById('hidq').value = ""; setCrit(null);

                        } else {
                            var gra = results.features[0];
                            view.extent = gra.geometry.extent.expand(1.5);
                            var psymbol = {
                                type: "simple-fill",
                                color: "rgba(138,43,226, 0.0)",
                                style: "solid",
                                outline: {
                                    color: "red",
                                    width: 2
                                }
                            };
                            tempGraphicsLayer.add(new Graphic({ geometry: gra.geometry, symbol: psymbol }));
                            var fl = new FeatureLayer({
                                url: "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/" + nlyr
                            });
                            var query = new Query();
                            query.geometry = gra.geometry;
                            var fldnm = "OFFCL_PRMT_ID";
                            if (nlyr === 7) {
                                fldnm = "WCR";
                                query.outFields = ["WCR"];
                            }
                            else {
                                query.outFields = ["OFFCL_PRMT_ID"];
                            }
                            //query.outFields = ["OFFCL_PRMT_ID"];
                            var sid = ",";
                            query.spatialRelationship = "intersects";
                            fl.queryFeatures(query).then(function (results) {
                                if (results.features.length > 0) {
                                    for (var i = 0; i < results.features.length; i++) {
                                        var n = results.features[i].getAttribute(fldnm);
                                        if (sid.indexOf(',' + n + ',') < 0) {
                                            sid += n + ",";
                                        }
                                    }

                                }
                                if (sid.length > 2) {

                                    sid = sid.substring(1);
                                    sid = sid.substring(0, sid.length - 1);
                                    document.getElementById('hidq').value = fldnm + " in (" + sid + ")"; setCrit({ type: "ids", ids: idList(sid) });
                                } else {
                                    document.getElementById('hidq').value = ""; setCrit(null);
                                    if (nlyr === 7) {
                                        alert("No well found in area of interest.");
                                    } else {
                                        alert("No permit found in area of interest.");
                                    }
                                }
                                hideBusy();

                            });
                        }
                    });
                } else {

                    document.getElementById('hidq').value = str;
                    setCrit(null);
                }
            }

        };

        formatDate = function (d) {
            var vard = new Date(d);
            var dt = "";
            var mon = vard.getMonth() + 1;
            if (mon < 10) dt = "0" + mon;
            else dt = mon;
            var dy = vard.getDay();
            if (dy < 10) dt += "/0" + dy;
            else dt += "/" + dy;
            dt += "/" + vard.getFullYear();
            return dt;
        };

        selectLL = function () {
            maplayer.findSublayerById(1).visible = false;
            maplayer.findSublayerById(0).visible = false;
            tempGraphicsLayer.removeAll();

            selLayer.removeAll();
            document.getElementById('hidq').value = ""; setCrit(null);
            document.getElementById('hidlst').value = "";
            if (!document.getElementById("dist").value) {
                alert("Please enter a valid buffer distance");
                return;
            }
            var d = parseFloat(document.getElementById("dist").value);
            if (isNaN(d)) {
                alert("Invalid buffer distance. Please enter valid buffer distance in mile.");
                return;
            } else {
                //if (d > 20 || d < 0) {
                //    alert("Buffer distance is exceeding max/min limit. Please enter valid buffer distance in mile (less than 20).");
                //    return;
                //}

                if (nlyr === 7) {
                    if (d > 5 || d < 0) {
                        alert("Buffer distance is exceeding max/min limit. Please enter valid buffer distance in mile (less than 5).");
                        return;
                    }

                } else {
                    if (d > 20 || d < 0) {
                        alert("Buffer distance is exceeding max/min limit. Please enter valid buffer distance in mile (less than 20).");
                        return;
                    }
                }

            }
            var d = parseFloat(document.getElementById("dist").value);
            if (parseFloat(document.getElementById('lat').value) && parseFloat(document.getElementById('lng').value)) {
                var lat = parseFloat(document.getElementById('lat').value);
                var lng = parseFloat(document.getElementById('lng').value);
                if (lng < 0) lng = 0 - lng;
                if (lat > 90 && lng > 90) {
                    var slat = lat % 100;
                    var mlat = (lat - slat) / 100 % 100;
                    var hlat = (lat - slat - (mlat * 100)) / 10000;
                    lat = hlat + mlat / 60 + slat / 3600;
                    var slng = lng % 100;
                    var mlng = (lng - slng) / 100 % 100;
                    var hlng = (lng - slng - (mlng * 100)) / 10000;
                    lng = hlng + mlng / 60 + slng / 3600;
                }
                if (lng > 80.85 && lng < 81.854 && lat > 27.288 && lat < 30.886) {
                    lng = 0 - lng;

                    //var buff = new Circle({ center: { x: lng, y: lat, spatialReference: { wkid: 4326 } }, radius: d, radiusUnit: "miles" });
                    var pnt = new Point({ x: lng, y: lat, spatialReference: { wkid: 4326 } });
                    var fl = new FeatureLayer({
                        url: "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/" + nlyr
                    });
                    var query = new Query();
                    query.geometry = pnt; // buff;
                    query.distance = d;
                    query.units = "miles";
                    var fldnm = "OFFCL_PRMT_ID";
                    if (nlyr === 7) {
                        fldnm = "WCR";
                        query.outFields = ["WCR"];
                    }
                    else {
                        query.outFields = ["OFFCL_PRMT_ID"];
                    }
                    var sid = ",";
                    query.spatialRelationship = "intersects";
                    fl.queryFeatures(query).then(function (results) {
                        if (results.features.length > 0) {
                            for (var i = 0; i < results.features.length; i++) {
                                var n = results.features[i].getAttribute(fldnm);
                                if (sid.indexOf(',' + n + ',') < 0) {
                                    sid += n + ",";
                                }
                            }

                        }
                        if (sid.length > 2) {

                            sid = sid.substring(1);
                            sid = sid.substring(0, sid.length - 1);
                            document.getElementById('hidq').value = fldnm + " in (" + sid + ")"; setCrit({ type: "ids", ids: idList(sid) });
                        } else {
                            document.getElementById('hidq').value = ""; setCrit(null);
                            if (nlyr === 7) {
                                alert("No well found in area of interest.");
                            } else {
                                alert("No permit found in area of interest.");
                            }
                        }
                    });
                    var buff = new Circle({ center: pnt, radius: d, radiusUnit: "miles" });
                    tempGraphicsLayer.add(new Graphic({
                        geometry: buff,
                        symbol: {
                            type: "simple-fill",
                            color: "rgba(138,43,226, 0.0)",
                            style: "solid",
                            outline: {
                                color: "red",
                                width: 2
                            }
                        }
                    }));
                    view.extent = buff.extent.expand(1.5);

                } else {
                    alert("Please enter Latitude/Longitude within district boundary.");
                }
            } else {
                alert("Please enter numeric value for Latitude/Longitude.");
            }


        };
        mapPoint = function () {
            tempGraphicsLayer.removeAll();
            maplayer.findSublayerById(1).visible = false;
            maplayer.findSublayerById(0).visible = false;
            selLayer.removeAll();
            document.getElementById('hidq').value = ""; setCrit(null);
            document.getElementById('hidlst').value = "";

            startSketch("point", {
                pointSymbol: {
                    type: "simple-marker",
                    style: "square",
                    color: "rgba(255,0,0, 0.8)",
                    size: "10px",
                    outline: {
                        color: [255, 255, 255],
                        width: 1
                    }
                },
                polylineSymbol: {
                    type: "simple-line",
                    color: "#8A2BE2",
                    width: "4",
                    style: "dash"
                },
                polygonSymbol: {
                    type: "simple-fill",
                    color: "rgba(138,43,226, 0.8)",
                    style: "solid",
                    outline: {
                        color: "white",
                        width: 1
                    }
                }
            }, function (evt) {
                if (evt.state === "complete") {
                    showBusy();
                    var d = parseFloat(document.getElementById("dist").value);

                    if (evt.graphic.geometry.type === "point") {

                        var fl = new FeatureLayer({
                            url: "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/" + nlyr
                        });
                        var query = new Query();
                        query.geometry = evt.graphic.geometry;
                        query.distance = d;
                        query.units = "miles";
                        //query.outFields = ["OFFCL_PRMT_ID"];
                        var fldnm = "OFFCL_PRMT_ID";
                        if (nlyr === 7) {
                            fldnm = "WCR";
                            query.outFields = ["WCR"];
                        }
                        else {
                            query.outFields = ["OFFCL_PRMT_ID"];
                        }
                        var sid = ",";
                        query.spatialRelationship = "intersects";
                        fl.queryFeatures(query).then(function (results) {
                            if (results.features.length > 0) {
                                for (var i = 0; i < results.features.length; i++) {
                                    var n = results.features[i].getAttribute(fldnm);
                                    if (sid.indexOf(',' + n + ',') < 0) {
                                        sid += n + ",";
                                    }
                                }

                            }
                            if (sid.length > 2) {

                                sid = sid.substring(1);
                                sid = sid.substring(0, sid.length - 1);
                                document.getElementById('hidq').value = fldnm + " in (" + sid + ")"; setCrit({ type: "ids", ids: idList(sid) });
                            } else {
                                document.getElementById('hidq').value = ""; setCrit(null);
                                if (nlyr === 7) {
                                    alert("No well found in area of interest.");
                                } else {
                                    alert("No permit found in area of interest.");
                                }
                            }
                        });
                        var buff = new Circle({ center: evt.graphic.geometry, radius: d, radiusUnit: "miles" });

                        tempGraphicsLayer.add(new Graphic({
                            geometry: buff,
                            symbol: {
                                type: "simple-fill",
                                color: "rgba(138,43,226, 0.0)",
                                style: "solid",
                                outline: {
                                    color: "red",
                                    width: 2
                                }
                            }
                        }));
                        view.extent = buff.extent.expand(1.5);
                       
                        hideBusy();
                    }
                }
            });

        };
        activatePoint = function () {
            document.getElementById('hidq').value = ""; setCrit(null);
            document.getElementById('hidlst').value = "";
            tempGraphicsLayer.removeAll();
            maplayer.findSublayerById(1).visible = false;
            maplayer.findSublayerById(0).visible = false;
            selLayer.removeAll();
            if (!document.getElementById("dist").value) {
                alert("Please enter a valid buffer distance");
                return;
            } else {
                var d = parseFloat(document.getElementById("dist").value);
                if (isNaN(d)) {
                    alert("Invalid buffer distance. Please enter valid buffer distance in mile.");
                    return;
                } else {
                    //if (d > 20 || d < 0) {
                    //    alert("Buffer distance is exceeding max/min limit. Please enter valid buffer distance in mile (less than 20).");
                    //    return;
                    //}
                    if (nlyr === 7) {
                        if (d > 5 || d < 0) {
                            alert("Buffer distance is exceeding max/min limit. Please enter valid buffer distance in mile (less than 5).");
                            return;
                        }

                    } else {
                        if (d > 20 || d < 0) {
                            alert("Buffer distance is exceeding max/min limit. Please enter valid buffer distance in mile (less than 20).");
                            return;
                        }
                    }
                }

                mapPoint();
            }
        }
        mapBox = function () {
            tempGraphicsLayer.removeAll();
            maplayer.findSublayerById(1).visible = false;
            maplayer.findSublayerById(0).visible = false;
            selLayer.removeAll();
            document.getElementById('hidq').value = ""; setCrit(null);
            document.getElementById('hidlst').value = "";
            startSketch("rectangle", {
                polygonSymbol: {
                    type: "simple-fill",
                    color: "rgba(138,43,226, 0.0)",
                    style: "solid",
                    outline: {
                        color: "red",
                        width: 2
                    }
                }
            }, function (evt) {
                if (evt.state === "complete") {
                    showBusy();
                    if (evt.graphic.geometry.type === "polygon") {
                        //evt.graphic.symbol = {
                        //    type: "simple-fill",
                        //    color: "rgba(138,43,226, 0.0)",
                        //    style: "solid",
                        //    outline: {
                        //        color: "red",
                        //        width: 2
                        //    }
                        //};
                        var num = geodeticAreaOperator.execute(evt.graphic.geometry, { unit: "square-miles" });
                        if ((num < 314 && (nlyr === 6 || nlyr === 8)) || (num < 78 && nlyr === 7)) {
                            var gra = new Graphic({
                                geometry: evt.graphic.geometry,
                                symbol: {
                                    type: "simple-fill",
                                    color: "rgba(138,43,226, 0.0)",
                                    style: "solid",
                                    outline: {
                                        color: "red",
                                        width: 2
                                    }
                                }
                            });
                            view.extent = evt.graphic.geometry.extent.expand(1.5);
                            var fl = new FeatureLayer({
                                url: "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/" + nlyr
                            });
                            var query = new Query();
                            query.geometry = evt.graphic.geometry;
                            //query.outFields = ["OFFCL_PRMT_ID"];
                            var fldnm = "OFFCL_PRMT_ID";
                            if (nlyr === 7) {
                                fldnm = "WCR";
                                query.outFields = ["WCR"];
                            }
                            else {
                                query.outFields = ["OFFCL_PRMT_ID"];
                            }
                            var sid = ",";

                            query.spatialRelationship = "intersects";
                            fl.queryFeatures(query).then(function (results) {
                                if (results.features.length > 0) {
                                    for (var i = 0; i < results.features.length; i++) {
                                        var n = results.features[i].getAttribute(fldnm);
                                        if (sid.indexOf(',' + n + ',') < 0) {
                                            sid += n + ",";
                                        }
                                    }

                                }
                                if (sid.length > 2) {

                                    sid = sid.substring(1);
                                    sid = sid.substring(0, sid.length - 1);
                                    document.getElementById('hidq').value = fldnm + " in (" + sid + ")"; setCrit({ type: "ids", ids: idList(sid) });
                                } else {
                                    document.getElementById('hidq').value = ""; setCrit(null);
                                    if (nlyr === 7) {
                                        alert("No well found in area of interest.");
                                    } else {
                                        alert("No permit found in area of interest.");
                                    }
                                }
                                hideBusy();

                            });
                            tempGraphicsLayer.add(gra);
                           

                        } else {
                            hideBusy();
                            alert("Area extends maximum allowed area. Please select a smaller area.");
                        }

                    }
                }
            });

        };
        mapPoly = function () {
            document.getElementById('hidq').value = ""; setCrit(null);
            document.getElementById('hidlst').value = "";
            tempGraphicsLayer.removeAll();
            maplayer.findSublayerById(1).visible = false;
            maplayer.findSublayerById(0).visible = false;
            selLayer.removeAll();
            startSketch("polygon", {
                polygonSymbol: {
                    type: "simple-fill",
                    color: "rgba(138,43,226, 0.0)",
                    style: "solid",
                    outline: {
                        color: "red",
                        width: 2
                    }
                }
            }, function (evt) {
                if (evt.state === "complete") {
                    showBusy();
                    if (evt.graphic.geometry.type === "polygon") {
                        var num = geodeticAreaOperator.execute(evt.graphic.geometry, { unit: "square-miles" });
                        // if (num < 314) {
                        if ((num < 314 && (nlyr === 6 || nlyr === 8)) || (num < 78 && nlyr === 7)) {
                            var gra = new Graphic({
                                geometry: evt.graphic.geometry,
                                symbol: {
                                    type: "simple-fill",
                                    color: "rgba(138,43,226, 0.0)",
                                    style: "solid",
                                    outline: {
                                        color: "red",
                                        width: 2
                                    }
                                }
                            });
                            var fl = new FeatureLayer({
                                url: "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/" + nlyr
                            });
                            var query = new Query();
                            query.geometry = evt.graphic.geometry;
                            var fldnm = "OFFCL_PRMT_ID";
                            if (nlyr === 7) {
                                fldnm = "WCR";
                                query.outFields = ["WCR"];
                            }
                            else {
                                query.outFields = ["OFFCL_PRMT_ID"];
                            }
                            //query.outFields = ["OFFCL_PRMT_ID"];
                            var sid = ",";
                            query.spatialRelationship = "intersects";
                            fl.queryFeatures(query).then(function (results) {
                                if (results.features.length > 0) {
                                    for (var i = 0; i < results.features.length; i++) {
                                        var n = results.features[i].getAttribute(fldnm);
                                        if (sid.indexOf(',' + n + ',') < 0) {
                                            sid += n + ",";
                                        }
                                    }

                                }
                                if (sid.length > 2) {

                                    sid = sid.substring(1);
                                    sid = sid.substring(0, sid.length - 1);
                                    document.getElementById('hidq').value = fldnm + " in (" + sid + ")"; setCrit({ type: "ids", ids: idList(sid) });
                                } else {
                                    document.getElementById('hidq').value = ""; setCrit(null);
                                    if (nlyr === 7) {
                                        alert("No well found in area of interest.");
                                    } else {
                                        alert("No permit found in area of interest.");
                                    }
                                }
                                hideBusy();

                            });
                            view.extent = evt.graphic.geometry.extent.expand(2);
                            tempGraphicsLayer.add(gra);
                         

                        } else {
                            hideBusy();
                            alert("Area extends maximum allowed area. Please select a smaller area.");
                        }
                    }
                }
            });

        };
        clearMap = function () {
            document.getElementById('divBottom').style.display = "none";
            document.getElementById('divHide').style.display = "none";
            document.getElementById('divShow').style.display = "none";
            tempGraphicsLayer.removeAll();
            maplayer.findSublayerById(2).visible = false;
            maplayer.findSublayerById(1).visible = false;
            maplayer.findSublayerById(0).visible = false;
            selLayer.removeAll();
            hideBusy();
        }
        locate = function () {
            var addr = document.getElementById('ad').value;
            tempGraphicsLayer.removeAll();
            maplayer.findSublayerById(1).visible = false;
            maplayer.findSublayerById(0).visible = false;
            selLayer.removeAll();
            var d = parseFloat(document.getElementById("dist").value);
            if (isNaN(d)) {
                alert("Please enter numberic buffer distance.");
                return;

            } else {
                if (nlyr === 7) {
                    if (d > 5 || d < 0) {
                        alert("Buffer distance is exceeding max/min limit. Please enter valid buffer distance in mile (less than 5).");
                        return;
                    }

                } else {
                    if (d > 20 || d < 0) {
                        alert("Buffer distance is exceeding max/min limit. Please enter valid buffer distance in mile (less than 20).");
                        return;
                    }
                }
            }
            showBusy();
            locator.addressToLocations(geocodeUrl, {
                address: { SingleLine: addr },
                maxLocations: 1,
                outSpatialReference: view.spatialReference
            }).then(function (candidates) {
                if (!candidates || candidates.length === 0) {
                    hideBusy();
                    alert("Cannot find the address.");

                } else {

                    var pnt = candidates[0].location;
                    var buff = new Circle({ center: pnt, radius: d, radiusUnit: "miles" });
                    var fl = new FeatureLayer({
                        url: "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/" + nlyr
                    });
                    var query = new Query();
                    query.geometry = buff;
                    var fldnm = "OFFCL_PRMT_ID";
                    if (nlyr === 7) {
                        fldnm = "WCR";
                        query.outFields = ["WCR"];
                    }
                    else {
                        query.outFields = ["OFFCL_PRMT_ID"];
                    }
                    //query.outFields = ["OFFCL_PRMT_ID"];
                    var sid = ",";
                    query.spatialRelationship = "intersects";
                    fl.queryFeatures(query).then(function (results) {
                        if (results.features.length > 0) {
                            for (var i = 0; i < results.features.length; i++) {
                                var n = results.features[i].getAttribute(fldnm);
                                if (sid.indexOf(',' + n + ',') < 0) {
                                    sid += n + ",";
                                }
                            }

                        }

                        if (sid.length > 2) {

                            sid = sid.substring(1);
                            sid = sid.substring(0, sid.length - 1);
                            document.getElementById('hidq').value = fldnm + " in (" + sid + ")"; setCrit({ type: "ids", ids: idList(sid) });
                        } else {
                            document.getElementById('hidq').value = ""; setCrit(null);
                            if (nlyr === 7) {
                                alert("No well found in area of interest.");
                            } else {
                                alert("No permit found in area of interest.");
                            }
                        }
                        hideBusy();
                    });
                    tempGraphicsLayer.add(new Graphic({
                        geometry: buff,
                        symbol: {
                            type: "simple-fill",
                            color: "rgba(138,43,226, 0.0)",
                            style: "solid",
                            outline: {
                                color: "red",
                                width: 2
                            }
                        }
                    }));

                    view.extent = buff.extent.expand(1.5);

                }

            });
        }
        setLyr = function (n) {
            cancelAoiPermits();   // a pending lookup belongs to the previous permit type

            document.getElementById('hidc').value = n;
            nlyr = n;
            document.getElementById('divBottom').style.display = "none";
            tempGraphicsLayer.removeAll();
            selLayer.removeAll();
            maplayer.findSublayerById(1).visible = false;
            maplayer.findSublayerById(0).visible = false;
            map.removeAll();
            var theSelect = document.getElementById('aoisel');
            var len = theSelect.options.length;

            for (var i = (len - 1); i > -1; i--) {
                theSelect.remove(i);
            }


            layer = new FeatureLayer({
                url: "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/" + n
            });
            if (n === 7) {
                layer.outFields = ["SHAPE", "WCR", "CASINGDIA", "CASINGDPTH", "TOTDPTH", "LAT_NO", "LONG_NO", "CMP_DT", "CNTRCT", "ADDR", "CNTRCT", "LICNO", "LINK" ]
                layer.popupTemplate = popupTemplateW;
                theSelect.add(new Option("Search Option", ""));
                theSelect.add(new Option("County", "3"));
                theSelect.add(new Option("Section/Township/Range", "5"));
                //theSelect.add(new Option("Permit Number", "6"));
                //theSelect.add(new Option("Project Name", "7"));
                theSelect.add(new Option("License No.", "14"));
                theSelect.add(new Option("Address", "15"));
                theSelect.add(new Option("Latitude/Longitude", "16"));
                theSelect.add(new Option("Map Point", "17"));
                theSelect.add(new Option("Map Box", "12"));
                theSelect.add(new Option("Map Area", "13"));
                document.getElementById("lblStts").style.visibility = "hidden";
                document.getElementById("selStts").style.visibility = "hidden";
                document.getElementById("lblIsDt").innerHTML = "Comp. Date";



            }
            else {
                layer.outFields = ["SHAPE", "OBJECTID", "OFFCL_PRMT_ID", "SEQ_NO", "APPLICANT", "PRMT_EXPIR_DT", "PRMT_DECISION_DT", "PRMT_PROJ_NM", "RULE_TYPE_DESC", "PRMT_STTS", "LINK", "DTL_APP_NO" ];
                layer.popupTemplate = popupTemplate;
                theSelect.add(new Option("Search Option", ""));
                theSelect.add(new Option("Surface Water Basin", "1"));
                theSelect.add(new Option("Regulatory Mitigation Basin", "2"));
                theSelect.add(new Option("County", "3"));
                theSelect.add(new Option("City", "4"));
                theSelect.add(new Option("Section/Township/Range", "5"));
                theSelect.add(new Option("Permit Number", "6"));
                theSelect.add(new Option("Project Name", "7"));
                theSelect.add(new Option("Applicant Name", "8"));
                theSelect.add(new Option("Address", "9"));
                theSelect.add(new Option("Latitude/Longitude", "10"));
                theSelect.add(new Option("Map Point", "11"));
                theSelect.add(new Option("Map Box", "12"));
                theSelect.add(new Option("Map Area", "13"));
                document.getElementById("lblStts").style.visibility = "visible";
                document.getElementById("selStts").style.visibility = "visible";
                document.getElementById("lblIsDt").style.visibility = "visible";
                document.getElementById("lblIsDt").innerHTML = "Issue Date";
            }
            map.add(featureLayer);
            map.add(layer);
            map.add(maplayer);
            map.add(tempGraphicsLayer);
            map.add(selLayer);

            if (n === 6) {
                document.getElementById('divWet').style.display = "block";
            } else {

                document.getElementById('divWet').style.display = "none";
                document.getElementById('wetlnd').checked = false;
            }
            document.getElementById('hidq').value = ""; setCrit(null);
            document.getElementById('hidlst').value = "";
            document.getElementById('aoiArea').innerHTML = "";
            document.getElementById('aoiArea').style.display = "none";
            document.getElementById('divBottom').style.display = "none";
            document.getElementById('divHide').style.display = "none";
            document.getElementById('divShow').style.display = "none";
            document.getElementById('aoisel').selectedIndex = -1;
            view.closePopup();
        }
        search = function () {
            var dt1 = document.getElementById('fromD').value;
            var dt2 = document.getElementById('toD').value;
            view.closePopup();
            tempGraphicsLayer.removeAll();
            document.getElementById('hidlst').value = "";
            selLayer.removeAll();
            if (dt1 !== "") {
                if (validateDate(dt1)) {
                    if (dt2 !== "") {
                        if (validateDate(dt2)) {
                            var d1 = getDate(dt1);
                            var d2 = getDate(dt2);
                            if (d1 > d2) {
                                document.getElementById('hidt1').value = "";
                                document.getElementById('hidt2').value = "";
                                alert("Please check from/to date value.");
                                return;
                            }
                        }
                    }
                    document.getElementById('hidt1').value = dt1;
                } else {
                    document.getElementById('hidt1').value = "";
                    alert("Please enter valid date value mm/dd/yyyy.");
                    return;
                }

            } else {
                document.getElementById('hidt1').value = "";
            }
            if (dt2 !== "") {
                if (validateDate(dt2)) {
                    document.getElementById('hidt2').value = dt2;

                } else {
                    document.getElementById('hidt2').value = "";
                    alert("Please enter valid date value mm/dd/yyyy.");
                    return;
                }
            } else {
                document.getElementById('hidt2').value = "";
            }

            if (document.getElementById('selStts').selectedIndex > 0) {
                document.getElementById('hidst').value = document.getElementById('selStts').value;
            } else {
                document.getElementById('hidst').value = "";
            }
            if (document.getElementById('wetlnd').checked) {
                document.getElementById('hidwt').value = 1;
            } else {
                document.getElementById('hidwt').value = 0;
            }
            var aoisel = document.getElementById('aoisel');
            var n = parseInt(aoisel.options[aoisel.selectedIndex].value);
            if (n > 5 && n < 9) {
                str = "";
                var searchCrit = null;
                var prmt = document.getElementById("prmt").value;
                if (prmt !== "") {
                    if (n === 6) {
                        var permitList = [];
                        var pp = prmt.split(',');
                        for (var m = 0; m < pp.length; m++) {
                            if (pp[m].indexOf('-') > 0) {
                                var prmts = pp[m].split('-');
                                if (prmts.length == 2) {
                                    var pid = parseInt(prmts[0], 10);
                                    var pseq = parseInt(prmts[1], 10);
                                    if (pid && pseq) {
                                        if (str != "") str += " or ";
                                        str += "(offcl_prmt_id= " + pid + " and seq_no = " + pseq + ")";
                                        permitList.push({ id: pid, seq: pseq });
                                    }
                                }
                            } else {
                                var pid2 = parseInt(pp[m], 10);
                                if (pid2) {
                                    if (str != "") str += " or ";
                                    str += "(offcl_prmt_id= " + pid2 + ")";
                                    permitList.push({ id: pid2, seq: null });
                                }
                            }
                        }

                        if (str === "") {
                            alert("Please enter valid permit number.");
                            return;
                        }
                        searchCrit = { type: "permits", permits: permitList };
                    } else if (n === 7) {
                        str = "upper(PRMT_PROJ_NM) like '%" + sqlText(prmt.toUpperCase()) + "%'";
                        searchCrit = { type: "project", value: prmt };
                    } else if (n === 8) {
                        str = "upper(APPLICANT) like '%" + sqlText(prmt.toUpperCase()) + "%'";
                        searchCrit = { type: "applicant", value: prmt };
                    }
                    var f1 = new FeatureLayer({ url: "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/" + nlyr });
                    var query1 = new Query();
                    //query1.outFields = ["SHAPE", "offcl_prmt_id"];

                    query1.outFields = ["SHAPE", "OFFCL_PRMT_ID"];

                    query1.where = str;
                    var sid = ",";
                    f1.queryFeatures(query1).then(function (results) {
                        var extent;
                        var cnt = 0;
                        for (var i = 0; i < results.features.length; i++) {
                            var gra = results.features[i];
                            var psymbol = {
                                type: "simple-fill",
                                color: "rgba(138,43,226, 0.0)",
                                style: "solid",
                                outline: {
                                    color: "red",
                                    width: 2
                                }
                            };
                            tempGraphicsLayer.add(new Graphic({ geometry: gra.geometry, symbol: psymbol }));
                            if (cnt == 0) {
                                extent = gra.geometry.extent;
                            } else {
                                extent = extent.union(gra.geometry.extent);
                            }
                            var nn = results.features[i].attributes.OFFCL_PRMT_ID;
                            if (sid.indexOf(',' + nn + ',') < 0) {
                                sid += nn + ",";
                            }
                            cnt++;
                        }
                        if (sid.length > 2) {

                            sid = sid.substring(1);
                            sid = sid.substring(0, sid.length - 1);
                            view.extent = extent.expand(2);

                            document.getElementById('hidq').value = str;
                            setCrit(searchCrit);
                            document.getElementById('hidtp').value = n;
                            var sd = document.getElementById('hidt1').value;
                            var ed = document.getElementById('hidt2').value;
                            if (sd.length > 0) {
                                str += " and PRMT_DECISION_DT>= DATE '" + sd.split("/")[2] + "-" + sd.split("/")[0] + "-" + + sd.split("/")[1] + "' ";
                            }
                            if (ed.length > 0) {
                                str += " and PRMT_DECISION_DT<= DATE '" + ed.split("/")[2] + "-" + ed.split("/")[0] + "-" + + ed.split("/")[1] + "' ";
                            }
                            var ss = document.getElementById('hidst').value;
                            if (ss.length > 0) {
                                str += " and PRMT_STTS='" + ss + "' ";
                            }
                            document.getElementById('hidlst').value = str;

                            if (nlyr === 8) {
                                maplayer.findSublayerById(1).definitionExpression = str;
                                maplayer.findSublayerById(1).visible = true;

                                maplayer.findSublayerById(0).visible = false;
                                maplayer.findSublayerById(2).visible = false;

                            } else if (nlyr === 6) {
                                maplayer.findSublayerById(0).definitionExpression = str;
                                maplayer.findSublayerById(0).visible = true;
                                maplayer.findSublayerById(1).visible = false;
                                maplayer.findSublayerById(2).visible = false;

                            }
                            getData();
                        } else {
                            document.getElementById('hidq').value = ""; setCrit(null);

                            clearMap();
                            alert("No permit found.");
                            return;
                        }



                    });

                } else {
                    alert("Please enter " + aoisel.options[aoisel.selectedIndex].text.toLowerCase() + " value");
                    return;
                }

            }
            else if (n === 14) {
                var lic = document.getElementById("lic").value;
                if (lic !== "") {
                    if (isNumeric(lic)) {
                        str = "licno =" + parseInt(lic, 10);

                        document.getElementById('hidq').value = str;
                        setCrit({ type: "license", value: parseInt(lic, 10) });
                        document.getElementById('hidtp').value = n;
                        var sd = document.getElementById('hidt1').value;
                        var ed = document.getElementById('hidt2').value;
                        if (sd.length > 0) {
                            str += " and CMP_DT>= DATE '" + sd.split("/")[2] + "-" + sd.split("/")[0] + "-" + + sd.split("/")[1] + "' ";
                        }
                        if (ed.length > 0) {
                            str += " and CMP_DT<= DATE '" + ed.split("/")[2] + "-" + ed.split("/")[0] + "-" + + ed.split("/")[1] + "' ";
                        }

                        document.getElementById('hidlst').value = str;
                        var f1 = new FeatureLayer({ url: "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/" + nlyr });
                        var query1 = new Query();


                        query1.where = str;
                        f1.queryFeatureCount(query1).then(function (count) {
                            //var extent;
                            //var cnt = 0;
                            //for (var i = 0; i < results.features.length; i++) {
                            //    var gra = results.features[i];
                            //    var psymbol = {
                            //        type: "simple-marker",
                            //        color: "rgba(138,43,226, 0.0)",
                            //        style: "square"
                            //    };
                            //    tempGraphicsLayer.add(new Graphic({ geometry: gra.geometry, symbol: psymbol }));
                            //    if (cnt == 0) {
                            //        extent = gra.geometry.extent;
                            //    } else {
                            //        extent = extent.union(gra.geometry.extent);
                            //    }
                            //    var nn = results.features[i].attributes.WCR;
                            //    if (sid.indexOf(',' + nn + ',') < 0) {
                            //        sid += nn + ",";are
                            //    }
                            //    cnt++;
                            //}
                            //if (sid.length > 2) {

                            //    sid = sid.substring(1);
                            //    sid = sid.substring(0, sid.length - 1);
                            //    view.extent = extent.expand(2);

                            //if (n == 6) {
                            if (count > 0) {

                                maplayer.findSublayerById(2).definitionExpression = str;
                                maplayer.findSublayerById(0).visible = false;
                                maplayer.findSublayerById(1).visible = false;
                                maplayer.findSublayerById(2).visible = true;
                                getData();


                            } else {
                                document.getElementById('hidq').value = ""; setCrit(null);
                                document.getElementById('hidlst').value = "";
                                alert("No well found.");
                                return;

                            }

                        });

                    } else {
                        alert("Please enter license number only");
                        return;
                    }

                } else {

                    alert("Please enter license number");
                    return;
                }



            }
            
            else {
                var c = document.getElementById('hidc').value;

                document.getElementById('hidtp').value = n;
                var q = document.getElementById('hidq').value;
               

                if (q.indexOf('REG_ID') >= 0 || q.indexOf('NEST_ID') >= 0) {
                    q = q.replace("REG_ID=", "REG_ID like '%");
                    q = q.replace("NEST_ID=", "NEST_ID like '%");
                    q += "%'";
                }
                if (q === "" || c === "") {
                    alert("Please select search options");
                    return;
                } else {
                    if (nlyr === 7) {
                        //if (q.indexOf("wcr") < 0 && q.indexOf("=") < 0) {
                        //    q = " wcr in (" + q.replace('null', '0') + ")";

                        //}
                        var sd = document.getElementById('hidt1').value;
                        var ed = document.getElementById('hidt2').value;
                        if (sd.length > 0) {
                            q += " and CMP_DT>= DATE '" + sd.split("/")[2] + "-" + sd.split("/")[0] + "-" + + sd.split("/")[1] + "' ";
                        }
                        if (ed.length > 0) {
                            q += " and CMP_DT<= DATE '" + ed.split("/")[2] + "-" + ed.split("/")[0] + "-" + + ed.split("/")[1] + "' ";
                        }

                    } else {
                        //if (q.indexOf("offcl") < 0 && q.indexOf("=") < 0) {
                        //    q = " offcl_prmt_id in (" + q.replace('null', '0') + ")";

                        //}
                        var sd = document.getElementById('hidt1').value;
                        var ed = document.getElementById('hidt2').value;
                        if (sd.length > 0) {
                            q += " and PRMT_DECISION_DT>= DATE '" + sd.split("/")[2] + "-" + sd.split("/")[0] + "-" + + sd.split("/")[1] + "' ";
                        }
                        if (ed.length > 0) {
                            q += " and PRMT_DECISION_DT<= DATE '" + ed.split("/")[2] + "-" + ed.split("/")[0] + "-" + + ed.split("/")[1] + "' ";
                        }
                        var ss = document.getElementById('hidst').value;
                        if (ss.length > 0) {
                            q += " and PRMT_STTS='" + ss + "' ";
                        }
                    }

                    document.getElementById('hidlst').value = q;
                    if (nlyr === 8) {
                        maplayer.findSublayerById(1).definitionExpression = q;
                        maplayer.findSublayerById(1).visible = true;

                        maplayer.findSublayerById(0).visible = false;
                        maplayer.findSublayerById(2).visible = false;

                    } else if (nlyr === 6) {
                        maplayer.findSublayerById(0).definitionExpression = q;
                        maplayer.findSublayerById(0).visible = true;
                        maplayer.findSublayerById(1).visible = false;
                        maplayer.findSublayerById(2).visible = false;

                    } else if (nlyr === 7) {
                        maplayer.findSublayerById(2).definitionExpression = q;
                        maplayer.findSublayerById(0).visible = false;
                        maplayer.findSublayerById(1).visible = false;
                        maplayer.findSublayerById(2).visible = true;

                    }
                    getData();
                }
            };
        }
        zoomTo = function (n, m) {
            selLayer.removeAll();
            var f1 = new FeatureLayer({ url: "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/" + nlyr });
            var query1 = new Query();
            query1.outFields = ["SHAPE"];
            query1.where = "offcl_prmt_id=" + n + " and seq_no=" + m;
            f1.queryFeatures(query1).then(function (results) {
                var extent;
                var cnt = 0;
                for (var h = 0; h < results.features.length; h++) {
                    var gra = results.features[h];
                    var psymbol = {
                        type: "simple-fill",
                        color: "rgba(138,143,0, 0.0)",
                        style: "solid",
                        outline: {
                            color: "#0000ff",
                            width: 2
                        }
                    };
                    selLayer.add(new Graphic({ geometry: gra.geometry, symbol: psymbol }));
                    if (cnt == 0) {
                        extent = gra.geometry.extent;
                    } else {
                        extent = extent.union(gra.geometry.extent);
                    }
                    cnt++;
                }
                if (cnt > 0) {
                    view.extent = extent.expand(2);
                } else {
                    alert("This permit sequence is not mapped.");
                }
            });
        };
        zoomTo2 = function (n) {
            selLayer.removeAll();
            var f1 = new FeatureLayer({ url: "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtsjr/MapServer/" + nlyr });
            var query1 = new Query();
            query1.outFields = ["SHAPE"];
            query1.where = "wcr=" + n;
            f1.queryFeatures(query1).then(function (results) {
                var extent;

                var gra = results.features[0];

                var psymbol = {
                    type: "simple-marker",  // autocasts as new SimpleMarkerSymbol()
                    style: "square",
                    color: "rgba(138,143,0, 0.0)",
                    outline: {
                        color: "#0000ff",
                        width: 2
                    },
                    size: "20px"   // pixels

                };
                selLayer.add(new Graphic({ geometry: gra.geometry, symbol: psymbol }));

                //if (cnt > 0) {
                extent = new Extent({
                    xmin: gra.geometry.x - 1000, ymin: gra.geometry.y - 1000, xmax: gra.geometry.x + 1000, ymax: gra.geometry.y + 1000, spatialReference: {
                        wkid: 102100
                    }
                });
                view.extent = extent;
                //    //view.goTo({ center: [-112, 38], zoom: 15 });
                //} else {
                //    alert("This well is not mapped.");
                //}
            });
        };
        getshape = function () {
            // var dataurl = "http://gisprod02/arcgis/rest/services/SVC/prmtbnd/MapServer/1/query?where=offcl_prmt_id%3E167000&text=&objectIds=&time=&geometry=&geometryType=esriGeometryEnvelope&inSR=&spatialRel=esriSpatialRelIntersects&relationParam=&outFields=offcl_prmt_id&returnGeometry=true&returnTrueCurves=false&maxAllowableOffset=&geometryPrecision=&outSR=&having=&returnIdsOnly=false&returnCountOnly=false&orderByFields=&groupByFieldsForStatistics=&outStatistics=&returnZ=false&returnM=false&gdbVersion=&historicMoment=&returnDistinctValues=false&resultOffset=&resultRecordCount=&queryByDistance=&returnExtentOnly=false&datumTransformation=&parameterValues=&rangeValues=&quantizationParameters=&f=json";
            if (nlyr === 7) {
                var dataurl = "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtbnd/MapServer/2/query";

                if (document.getElementById("hidlst").value.length === 0) return;
                var ss = document.getElementById("hidlst").value;
                window.open(dataurl + "?where=" + ss + "&outFields=WCR,CNTRCT,LICNO&f=KMZ", "_blank");
                /*var headers = {
                    "Content-Type": "application/x-www-form-urlencoded"
                };

                var ss = document.getElementById("hidlst").value;

                var req = esriRequest(dataurl, {
                    method: "post",
                    query: {
                        f: "kmz",
                        where: ss,
                        outFields: "wcr, CNTRCT, LICNO",
                        returnGeometry: true,
                        returnIdsOnly: false,
                        returnCountOnly: false

                    },
                    responseType: "arraybuffer"
                }).then(function (response) {

                    var filename = "sjrwell.kmz";
                    var blob = new Blob([response.data], { 'type': 'application/vnd.google-earth.kmz' });
                    var a = document.createElement('a');
                    a.href = window.URL.createObjectURL(blob);
                    a.download = filename;
                    a.click();

                });*/


            }
            else {
                var lid = 2;
                if (nlyr === 8) { lid = 1; }
                else if (nlyr === 6) { lid = 0; }
                if (lid === 2) return;
                var dataurl = "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtbnd/MapServer/" + lid + "/query";

                if (document.getElementById("hidlst").value.length === 0) return;
                var ss = document.getElementById("hidlst").value;
                window.open(dataurl + "?where=" + ss + "&outFields=OFFCL_PRMT_ID,SEQ_NO&f=KMZ", "_blank");
                /*
                var headers = {
                    "Content-Type": "application/x-www-form-urlencoded"
                };

                var ss = document.getElementById("hidlst").value;
                console.log(dataurl);
                console.log(ss);
                console.log(dataurl + "?where=" + ss + "&outFields=OFFCL_PRMT_ID, SEQ_NO&f=KMZ");
                
                var req = esriRequest(dataurl, {
                    method: "post",
                    query: {
                        f: "kmz",
                        where: ss,
                        outFields: "offcl_prmt_id, seq_no",
                        geometryType: "esriGeometryEnvelope",
                        returnGeometry: true,
                        returnIdsOnly: false,
                        returnCountOnly: false

                    },
                    responseType: "arraybuffer"
                }).then(function (response) {
                    console.log(response);
                    var filename = "sjrpermit.kmz";
                    var blob = new Blob([response.data], { 'type': 'application/vnd.google-earth.kmz' });
                    var a = document.createElement('a');
                    a.href = window.URL.createObjectURL(blob);
                    a.download = filename;
                    a.click();

                });*/
            }
    }
    getshape0 = function () {
        // var dataurl = "http://gisprod02/arcgis/rest/services/SVC/prmtbnd/MapServer/1/query?where=offcl_prmt_id%3E167000&text=&objectIds=&time=&geometry=&geometryType=esriGeometryEnvelope&inSR=&spatialRel=esriSpatialRelIntersects&relationParam=&outFields=offcl_prmt_id&returnGeometry=true&returnTrueCurves=false&maxAllowableOffset=&geometryPrecision=&outSR=&having=&returnIdsOnly=false&returnCountOnly=false&orderByFields=&groupByFieldsForStatistics=&outStatistics=&returnZ=false&returnM=false&gdbVersion=&historicMoment=&returnDistinctValues=false&resultOffset=&resultRecordCount=&queryByDistance=&returnExtentOnly=false&datumTransformation=&parameterValues=&rangeValues=&quantizationParameters=&f=json";
        if (nlyr === 7) {
            var dataurl = "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtbnd/MapServer/2/query";

            if (document.getElementById("hidlst").value.length === 0) return;
            var headers = {
                "Content-Type": "application/x-www-form-urlencoded"
            };

            var ss = document.getElementById("hidlst").value;

            var req = esriRequest(dataurl, {
                method: "post",
                query: {
                    f: "kmz",
                    where: ss,
                    outFields: "wcr, CNTRCT, LICNO",
                    returnGeometry: true,
                    returnIdsOnly: false,
                    returnCountOnly: false

                },
                responseType: "arraybuffer"
            }).then(function (response) {

                var filename = "sjrwell.kmz";
                var blob = new Blob([response.data], { 'type': 'application/vnd.google-earth.kmz' });
                var a = document.createElement('a');
                a.href = window.URL.createObjectURL(blob);
                a.download = filename;
                a.click();

            });

        }
        else {
            var lid = 2;
            if (nlyr === 8) { lid = 1; }
            else if (nlyr === 6) { lid = 0; }
            if (lid === 2) return;
            var dataurl = "https://permitting.sjrwmd.com/arcgis02/rest/services/SVC/prmtbnd/MapServer/" + lid + "/query";

            if (document.getElementById("hidlst").value.length === 0) return;
            var headers = {
                "Content-Type": "application/x-www-form-urlencoded"
            };

            var ss = document.getElementById("hidlst").value;
            console.log(dataurl);
            console.log(ss);
            var req = esriRequest(dataurl, {
                method: "post",
                query: {
                    f: "kmz",
                    where: ss,
                    outFields: "offcl_prmt_id, seq_no",
                    geometryType: "esriGeometryEnvelope",
                    returnGeometry: true,
                    returnIdsOnly: false,
                    returnCountOnly: false

                },
                responseType: "arraybuffer"
            }).then(function (response) {
                console.log(response);
                var filename = "sjrpermit.kmz";
                var blob = new Blob([response.data], { 'type': 'application/vnd.google-earth.kmz' });
                var a = document.createElement('a');
                a.href = window.URL.createObjectURL(blob);
                a.download = filename;
                a.click();

            });
        }
    }

}
