var closetimer;
var basins = [
    { name: 'Florida Ridge', val: 'Florida Ridge' },
    { name: 'Indian River Lagoon', val: 'Indian River Lagoon' },
    { name: 'Lake George', val: 'Lake George' },
    { name: 'Lower St. Johns River', val: 'Lower St. Johns River' },
    { name: 'Middle St. Johns River', val: 'Middle St. Johns River' },
    { name: 'Nassau River', val: 'Nassau River' },
    { name: 'Northern Coastal', val: 'Northern Coastal' },
    { name: 'Ocklawaha River', val: 'Ocklawaha River' },
    { name: 'St. Marys River', val: 'St. Marys River' },
    { name: 'Upper St. Johns River', val: 'Upper St. Johns River' }
];
var county = [
    { name: 'Alachua', val: 'Alachua' },
    { name: 'Baker', val: 'Baker' },
    { name: 'Bradford', val: 'Bradford' },
    { name: 'Brevard', val: 'Brevard' },
    { name: 'Clay', val: 'Clay' },
    { name: 'Duval', val: 'Duval' },
    { name: 'Flagler', val: 'Flagler' },
    { name: 'Indian River', val: 'Indian River' },
    { name: 'Lake', val: 'Lake' },
    { name: 'Marion', val: 'Marion' },
    { name: 'Nassau', val: 'Nassau' },
    { name: 'Okeechobee', val: 'Okeechobee' },
    { name: 'Orange', val: 'Orange' },
    { name: 'Osceola', val: 'Osceola' },
    { name: 'Putnam', val: 'Putnam' },
    { name: 'Seminole', val: 'Seminole' },
    { name: 'St. Johns', val: 'St. Johns' },
    { name: 'Volusia', val: 'Volusia' }
];

//var regbsn = [
//    { name: 'Central Indian River Lagoon', val: 'Central Indian River Lagoon' },
//    { name: 'Crescent Lake', val: 'Crescent Lake' },
//    { name: 'Econlockhatchee River Nested', val: 'Econlockhatchee River Nested' },
//    { name: 'Florida Ridge', val: 'Florida Ridge' },
//    { name: 'Halifax River', val: 'Halifax River' },
//    { name: 'Lake Jesup', val: 'Lake Jesup' },
//    { name: 'Middle & Lower St. Marys River', val: 'Middle & Lower St. Marys River' },
//    { name: 'Nassau River', val: 'Nassau River' },
//    { name: 'Northern Indian River Lagoon', val: 'Northern Indian River Lagoon' },
//    { name: 'Northern Ocklawaha River', val: 'Northern Ocklawaha River' },
//    { name: 'Northern St. Johns River & Northern Coastal', val: 'Northern St. Johns River & Northern Coastal' },
//    { name: 'Palatlakaha River Nested', val: 'Palatlakaha River Nested' },
//    { name: 'Pellicer Creek & Matanzas River', val: 'Pellicer Creek & Matanzas River' },
//    { name: 'Sixmile & Julington Creeks Nested', val: 'Sixmile & Julington Creeks Nested' },
//    { name: 'Southern Ocklawaha River', val: 'Southern Ocklawaha River' },
//    { name: 'St. Johns River (Canaveral Marshes to Wekiva)', val: 'St. Johns River (Canaveral Marshes to Wekiva)' },
//    { name: 'St. Johns River (Wekiva to Welaka)', val: 'St. Johns River (Wekiva to Welaka)' },
//    { name: 'St. Johns River (Welaka to Bayard)', val: 'St. Johns River (Welaka to Bayard)' },
//    { name: 'Tolomato River & Intracoastal Nested', val: 'Tolomato River & Intracoastal Nested' },
//    { name: 'Upper St. Marys River', val: 'Upper St. Marys River' },
//    { name: ' Wekiva River Nested', val: ' Wekiva River Nested' },
//    { name: 'Western Etoniah Lakes', val: 'Western Etoniah Lakes' }
//];
/*var regbsn = [
    { name: 'Central Indian River Lagoon', val: '22' },
    { name: 'Crescent Lake', val: '16' },
    { name: 'Econlockhatchee River Nested', val: '18' },
    { name: 'Florida Ridge', val: '10' },
    { name: 'Halifax River', val: '17' },
    { name: 'Lake Jesup', val: '23' },
    { name: 'Middle & Lower St. Marys River', val: '2' },
    { name: 'Nassau River', val: '3' },
    { name: 'Northern Indian River Lagoon', val: '21' },
    { name: 'Northern Ocklawaha River', val: '11' },
    { name: 'Northern St. Johns River & Northern Coastal', val: '4' },
    { name: 'Palatlakaha River Nested', val: '12' },
    { name: 'Pellicer Creek & Matanzas River', val: '9' },
    { name: 'Sixmile & Julington Creeks Nested', val: '4' },
    { name: 'Southern Ocklawaha River', val: '12' },
    { name: 'Southern St. Johns River', val: '20' },
    { name: 'St. Johns River (Canaveral Marshes to Wekiva)', val: '18' },
    { name: 'St. Johns River (Wekiva to Welaka)', val: '14' },
    { name: 'St. Johns River (Welaka to Bayard)', val: '8' },
    { name: 'Tolomato River & Intracoastal Nested', val: '4' },
    { name: 'Upper St. Marys River', val: '1' },
    { name: 'Wekiva River Nested', val: '14' },
    { name: 'Western Etoniah Lakes', val: '7' },
]; */
var regbsn = [
    { name: 'Central Indian River Lagoon', val: '22' },
    { name: 'Crescent Lake', val: '16' },
    { name: 'Econlockhatchee River Nested', val: '-19' },
    { name: 'Florida Ridge', val: '10' },
    { name: 'Halifax River', val: '17' },
    { name: 'Lake Jesup', val: '23' },
    { name: 'Middle & Lower St. Marys River', val: '2' },
    { name: 'Nassau River', val: '3' },
    { name: 'Northern Indian River Lagoon', val: '21' },
    { name: 'Northern Ocklawaha River', val: '11' },
    { name: 'Northern St. Johns River & Northern Coastal', val: '4' },
    { name: 'Palatlakaha River Nested', val: '-13' },
    { name: 'Pellicer Creek & Matanzas River', val: '9' },
    { name: 'Sixmile & Julington Creeks Nested', val: '-5' },
    { name: 'Southern Ocklawaha River', val: '12' },
    { name: 'Southern St. Johns River', val: '20' },
    { name: 'St. Johns River (Canaveral Marshes to Wekiva)', val: '18' },
    { name: 'St. Johns River (Wekiva to Welaka)', val: '14' },
    { name: 'St. Johns River (Welaka to Bayard)', val: '8' },
    { name: 'Tolomato River & Intracoastal Nested', val: '-6' },
    { name: 'Upper St. Marys River', val: '1' },
    { name: 'Wekiva River Nested', val: '-15' },
    { name: 'Western Etoniah Lakes', val: '7' },
];
var city = [
    { name: 'Altamonte Springs', val: 'Altamonte Springs' },
    { name: 'Altoona', val: 'Altoona' },
    { name: 'Apopka', val: 'Apopka' },
    { name: 'Asbury Lake', val: 'Asbury Lake' },
    { name: 'Astatula', val: 'Astatula' },
    { name: 'Astor', val: 'Astor' },
    { name: 'Atlantic Beach', val: 'Atlantic Beach' },
    { name: 'Azalea Park', val: 'Azalea Park' },
    { name: 'Baldwin', val: 'Baldwin' },
    { name: 'Bellair-Meadowbrook Terrace', val: 'Bellair-Meadowbrook Terrace' },
    { name: 'Belle Isle', val: 'Belle Isle' },
    { name: 'Belleview', val: 'Belleview' },
    { name: 'Beverly Beach', val: 'Beverly Beach' },
    { name: 'Bithlo', val: 'Bithlo' },
    { name: 'Bunnell', val: 'Bunnell' },
    { name: 'Butler Beach', val: 'Butler Beach' },
    { name: 'Callahan', val: 'Callahan' },
    { name: 'Cape Canaveral', val: 'Cape Canaveral' },
    { name: 'Casselberry', val: 'Casselberry' },
    { name: 'Christmas', val: 'Christmas' },
    { name: 'Chuluota', val: 'Chuluota' },
    { name: 'Citrus Ridge', val: 'Citrus Ridge' },
    { name: 'Clermont', val: 'Clermont' },
    { name: 'Cocoa', val: 'Cocoa' },
    { name: 'Cocoa Beach', val: 'Cocoa Beach' },
    { name: 'Cocoa West', val: 'Cocoa West' },
    { name: 'Conway', val: 'Conway' },
    { name: 'Crescent Beach', val: 'Crescent Beach' },
    { name: 'Crescent City', val: 'Crescent City' },
    { name: 'Daytona Beach', val: 'Daytona Beach' },
    { name: 'Daytona Beach Shores', val: 'Daytona Beach Shores' },
    { name: 'De Bary', val: 'De Bary' },
    { name: 'De Land', val: 'De Land' },
    { name: 'De Land Southwest', val: 'De Land Southwest' },
    { name: 'De Leon Springs', val: 'De Leon Springs' },
    { name: 'Deltona', val: 'Deltona' },
    { name: 'East Palatka', val: 'East Palatka' },
    { name: 'Eatonville', val: 'Eatonville' },
    { name: 'Edgewater', val: 'Edgewater' },
    { name: 'Edgewood', val: 'Edgewood' },
    { name: 'Eustis', val: 'Eustis' },
    { name: 'Fairview Shores', val: 'Fairview Shores' },
    { name: 'Fellsmere', val: 'Fellsmere' },
    { name: 'Fern Park', val: 'Fern Park' },
    { name: 'Fernandina Beach', val: 'Fernandina Beach' },
    { name: 'Ferndale', val: 'Ferndale' },
    { name: 'Flagler Beach', val: 'Flagler Beach' },
    { name: 'Florida Ridge', val: 'Florida Ridge' },
    { name: 'Forest City', val: 'Forest City' },
    { name: 'Fruit Cove', val: 'Fruit Cove' },
    { name: 'Fruitland Park', val: 'Fruitland Park' },
    { name: 'Gainesville', val: 'Gainesville' },
    { name: 'Geneva', val: 'Geneva' },
    { name: 'Gifford', val: 'Gifford' },
    { name: 'Glen St. Mary', val: 'Glen St. Mary' },
    { name: 'Glencoe', val: 'Glencoe' },
    { name: 'Goldenrod', val: 'Goldenrod' },
    { name: 'Gotha', val: 'Gotha' },
    { name: 'Green Cove Springs', val: 'Green Cove Springs' },
    { name: 'Groveland', val: 'Groveland' },
    { name: 'Hastings', val: 'Hastings' },
    { name: 'Hawthorne', val: 'Hawthorne' },
    { name: 'Heathrow', val: 'Heathrow' },
    { name: 'Hilliard', val: 'Hilliard' },
    { name: 'Holden Heights', val: 'Holden Heights' },
    { name: 'Holly Hill', val: 'Holly Hill' },
    { name: 'Howey-in-the-Hills', val: 'Howey-in-the-Hills' },
    { name: 'Indialantic', val: 'Indialantic' },
    { name: 'Indian Harbour Beach', val: 'Indian Harbour Beach' },
    { name: 'Indian River Shores', val: 'Indian River Shores' },
    { name: 'Interlachen', val: 'Interlachen' },
    { name: 'Jacksonville', val: 'Jacksonville' },
    { name: 'Jacksonville Beach', val: 'Jacksonville Beach' },
    { name: 'June Park', val: 'June Park' },
    { name: 'Keystone Heights', val: 'Keystone Heights' },
    { name: 'Lady Lake', val: 'Lady Lake' },
    { name: 'Lake Butter', val: 'Lake Butter' },
    { name: 'Lake Helen', val: 'Lake Helen' },
    { name: 'Lake Kathryn', val: 'Lake Kathryn' },
    { name: 'Lake Mack-Forest Hills', val: 'Lake Mack-Forest Hills' },
    { name: 'Lake Mary', val: 'Lake Mary' },
    { name: 'Lakeside', val: 'Lakeside' },
    { name: 'Leesburg', val: 'Leesburg' },
    { name: 'Lisbon', val: 'Lisbon' },
    { name: 'Lockhart', val: 'Lockhart' },
    { name: 'Longwood', val: 'Longwood' },
    { name: 'Macclenny', val: 'Macclenny' },
    { name: 'Maitland', val: 'Maitland' },
    { name: 'Malabar', val: 'Malabar' },
    { name: 'Marineland', val: 'Marineland' },
    { name: 'Mascotte', val: 'Mascotte' },
    { name: 'McIntosh', val: 'McIntosh' },
    { name: 'Melbourne', val: 'Melbourne' },
    { name: 'Melbourne Beach', val: 'Melbourne Beach' },
    { name: 'Melbourne Village', val: 'Melbourne Village' },
    { name: 'Merritt Island', val: 'Merritt Island' },
    { name: 'Micanopy', val: 'Micanopy' },
    { name: 'Micco', val: 'Micco' },
    { name: 'Middleburg', val: 'Middleburg' },
    { name: 'Midway', val: 'Midway' },
    { name: 'Mims', val: 'Mims' },
    { name: 'Minneola', val: 'Minneola' },
    { name: 'Montverde', val: 'Montverde' },
    { name: 'Mount Dora', val: 'Mount Dora' },
    { name: 'Mount Plymouth', val: 'Mount Plymouth' },
    { name: 'Nassau Village-Ratliff', val: 'Nassau Village-Ratliff' },
    { name: 'Neptune Beach', val: 'Neptune Beach' },
    { name: 'New Smyrna Beach', val: 'New Smyrna Beach' },
    { name: 'North Beach', val: 'North Beach' },
    { name: 'North De Land', val: 'North De Land' },
    { name: 'Oak Hill', val: 'Oak Hill' },
    { name: 'Oakland', val: 'Oakland' },
    { name: 'Ocala', val: 'Ocala' },
    { name: 'Ocoee', val: 'Ocoee' },
    { name: 'Okahumpka', val: 'Okahumpka' },
    { name: 'Orange City', val: 'Orange City' },
    { name: 'Orange Park', val: 'Orange Park' },
    { name: 'Orchid', val: 'Orchid' },
    { name: 'Orlando', val: 'Orlando' },
    { name: 'Orlovista', val: 'Orlovista' },
    { name: 'Ormond Beach', val: 'Ormond Beach' },
    { name: 'Ormond-By-The-Sea', val: 'Ormond-By-The-Sea' },
    { name: 'Oviedo', val: 'Oviedo' },
    { name: 'Paisley', val: 'Paisley' },
    { name: 'Palatka', val: 'Palatka' },
    { name: 'Palm Bay', val: 'Palm Bay' },
    { name: 'Palm Coast', val: 'Palm Coast' },
    { name: 'Palm Shores', val: 'Palm Shores' },
    { name: 'Palm Valley', val: 'Palm Valley' },
    { name: 'Paradise Heights', val: 'Paradise Heights' },
    { name: 'Penney Farms', val: 'Penney Farms' },
    { name: 'Pierson', val: 'Pierson' },
    { name: 'Pine Castle', val: 'Pine Castle' },
    { name: 'Pine Hills', val: 'Pine Hills' },
    { name: 'Pine Lakes', val: 'Pine Lakes' },
    { name: 'Pittman', val: 'Pittman' },
    { name: 'Pomona Park', val: 'Pomona Park' },
    { name: 'Ponce Inlet', val: 'Ponce Inlet' },
    { name: 'Port Orange', val: 'Port Orange' },
    { name: 'Port St. John', val: 'Port St. John' },
    { name: 'Reddick', val: 'Reddick' },
    { name: 'Rockledge', val: 'Rockledge' },
    { name: 'Roseland', val: 'Roseland' },
    { name: 'Samsula-Spruce Creek', val: 'Samsula-Spruce Creek' },
    { name: 'Sanford', val: 'Sanford' },
    { name: 'Satellite Beach', val: 'Satellite Beach' },
    { name: 'Sawgrass', val: 'Sawgrass' },
    { name: 'Sebastian', val: 'Sebastian' },
    { name: 'Sharpes', val: 'Sharpes' },
    { name: 'Silver Lake', val: 'Silver Lake' },
    { name: 'Silver Springs Shores', val: 'Silver Springs Shores' },
    { name: 'Sky Lake', val: 'Sky Lake' },
    { name: 'Sorrento', val: 'Sorrento' },
    { name: 'South Apopka', val: 'South Apopka' },
    { name: 'South Beach', val: 'South Beach' },
    { name: 'South Daytona', val: 'South Daytona' },
    { name: 'South Patrick Shores', val: 'South Patrick Shores' },
    { name: 'St. Augustine', val: 'St. Augustine' },
    { name: 'St. Augustine Beach', val: 'St. Augustine Beach' },
    { name: 'St. Augustine Shores', val: 'St. Augustine Shores' },
    { name: 'St. Augustine South', val: 'St. Augustine South' },
    { name: 'Tangerine', val: 'Tangerine' },
    { name: 'Tavares', val: 'Tavares' },
    { name: 'Tildenville', val: 'Tildenville' },
    { name: 'Titusville', val: 'Titusville' },
    { name: 'Umatilla', val: 'Umatilla' },
    { name: 'Union Park', val: 'Union Park' },
    { name: 'Vero Beach', val: 'Vero Beach' },
    { name: 'Vero Beach South', val: 'Vero Beach South' },
    { name: 'Villano Beach', val: 'Villano Beach' },
    { name: 'Wabasso', val: 'Wabasso' },
    { name: 'Wabasso Beach', val: 'Wabasso Beach' },
    { name: 'Wedgefield', val: 'Wedgefield' },
    { name: 'Wekiwa Springs', val: 'Wekiwa Springs' },
    { name: 'Welaka', val: 'Welaka' },
    { name: 'West De Land', val: 'West De Land' },
    { name: 'West Melbourne', val: 'West Melbourne' },
    { name: 'West Vero Corridor', val: 'West Vero Corridor' },
    { name: 'Winter Beach', val: 'Winter Beach' },
    { name: 'Winter Garden', val: 'Winter Garden' },
    { name: 'Winter Park', val: 'Winter Park' },
    { name: 'Winter Springs', val: 'Winter Springs' },
    { name: 'Yalaha', val: 'Yalaha' },
    { name: 'Yulee', val: 'Yulee' },
    { name: 'Zellwood', val: 'Zellwood' }
];
var erpnum = ["4", "12", "13", "16", "18", "40", "42", "43", "44", "400"];
function populateAOI() {
    //$("#divBottom").css("display", "none");
    document.getElementById('divBottom').style.display = "none";
    clearMap();
    var aoisel = document.getElementById('aoisel');
    if (aoisel.selectedIndex < 1) return;
    var n = aoisel.options[aoisel.selectedIndex].value;
   
    var display = "";
    var i;
    switch (n) {
        case "1":
            display += "<select id='ad' title='basin' onchange='selectAOI(1)' style='width: 196px;'><optgroup label='select BASIN'><option/>";
            for (i = 0; i < basins.length; i++) {
                display += "<option value='" + basins[i].val + "'>" + basins[i].name + "</option>";
            } 
            display += "</optgroup></select>";
            break;
        case "2":
            display += "<select id='ad' title='regbasin' onchange='selectAOI(2)' style='width: 196px;'><optgroup label='select REG BASIN'><option/>";
            for (i = 0; i < regbsn.length; i++) {
                display += "<option value='" + regbsn[i].val + "' >" + regbsn[i].name + "</option>";
            }
          
            display += "</optgroup></select>";
            break;
        case "3":
            display += "<select id='ad' title='county' onchange='selectAOI(3)' class='sel0'><optgroup label='select COUNTY'><option/>";
            for (i = 0; i < county.length; i++) {
                display += "<option value='" + county[i].name + "' >" + county[i].name + "</option>";
            }
            display += "</optgroup></select>";
            break;
        case "4":
            display += "<select id='ad' title='city' onchange='selectAOI(4)' class='sel0'><optgroup label='select CITY'><option/>";
            for (i = 0; i < city.length; i++) {
                display += "<option value='" + city[i].name + "' >" + city[i].name + "</option>";
            }
            display += "</optgroup></select>";break;
        case "5":
            display = "S: <input type='text' name='sec' id='sec' title='section' class='sel2'/> T: <input type='text' name='twn' id='twn' title='township' class='sel2'/> R: <input type='text' name='rng' id='rng' title='range' class='sel2'/> <a title='STR' onclick='selectAOI(5)' class='goIcon'/>";
            break;
        case "6":
            display = "<input type='text' name='prmt' title='permit' id='prmt' class='sel0'/>"; //<img src='img/go.gif' onclick='selectAOI(6)' style='width: 30px; height: 20px; vertical-align:bottom'/></span>";
            break;
        case "7":
            display = "<input type='text' name='prmt' title='permit' id='prmt' class='sel0'/>"; //<img src='img/go.gif' onclick='selectAOI(7)' style='width: 30px; height: 20px; vertical-align:bottom'/></span>";
            break;
        case "8":
            display = "<input type='text' name='prmt' id='prmt'  title='permit' class='sel0'/>"; //<img src='img/go.gif' onclick='selectAOI(8)' style='width: 30px; height: 20px; vertical-align:bottom'/></span>";
            break;

        case "9":
            display = "<input type='text' name='ad' id='ad' class='sel0'  title='location'/><br/>Buffer:<input type='text' name='dist' id='dist' title='buffer' class='sel2' value=10 /> mi (max 20 mi) &nbsp;<a title='locate' onclick='locate()' class='goIcon'/>";
            break;
        case "10":
            display = "Latitude: <input type='text' name='lat' id='lat' title='latitude' class='sel3'/> Longitude: <input type='text' name='lng' id='lng' title='longitude' class='sel3'/><br/>Buffer: &nbsp;&nbsp;&nbsp;&nbsp;<input type='text' name='dist' title='buffer' id='dist' class='sel2' value=10 /> mi (max 20) <a onclick='selectLL()' class='goIcon' title='go to Lat/Long' />";
            break;
        case "11":

            display = "Buffer: <input type='text' name='dist' id='dist' title='buffer' class='sel2' value=10 /> &nbsp;mi (max 20 mi) &nbsp;<br/>Click go to activate map click point <a onclick='javascript:activatePoint();' title='start click' class='goIcon'/>";
            break;
        case "12":
            display = "Click go to start drawing of a box<br/>around area of interest. <a onclick='javascript:mapBox();' class='goIcon' title='start draw box'/>";

            break;
        case "13":
            display = "Click go to start drawing of area of<br/>interest, double click to finish <a onclick='javascript:mapPoly();' class='goIcon' title='start draw area'/>";

            break;
        case "14":
            display = "<input type='text' name='lic' id='lic'  title='license no' class='sel0'/>"; //<img src='img/go.gif' onclick='selectAOI(8)' style='width: 30px; height: 20px; vertical-align:bottom'/></span>";
            break;           
        case "15":
            display = "<input type='text' name='ad' id='ad' class='sel0'  title='location'/><br/>Buffer:<input type='text' name='dist' id='dist' title='buffer' class='sel2' value=1 /> mi (max 5 mi) &nbsp;<a title='locate' onclick='locate()' class='goIcon'/>";
            break;
        case "16":
            display = "Latitude: <input type='text' name='lat' id='lat' title='latitude' class='sel3'/> Longitude: <input type='text' name='lng' id='lng' title='longitude' class='sel3'/><br/>Buffer: &nbsp;&nbsp;&nbsp;&nbsp;<input type='text' name='dist' title='buffer' id='dist' class='sel2' value=1 /> mi (max 5) <a onclick='selectLL()' class='goIcon' title='go to Lat/Long' />";
            break;
        case "17":
            display = "Buffer: <input type='text' name='dist' id='dist' title='buffer' class='sel2' value=1 /> &nbsp;mi (max 5 mi) &nbsp;<br/>Click go to activate map click point <a onclick='javascript:activatePoint();' title='start click' class='goIcon'/>";
            break;
    }
   document.getElementById('aoiArea').innerHTML = display;
   document.getElementById('aoiArea').style.display = "block";
}
function showBusy() {
    document.getElementById("loading").style.display = "block";
}
function hideBusy() {
    document.getElementById("loading").style.display = "none";
}
function clearSrch() {
    document.getElementById("loading").style.display = "none";
    clearMap();
    document.getElementById('aoisel').selectedIndex = 0;
    document.getElementById('aoiArea').style.display = 'none';
}
function showSelection() {
   // cancelHideSelection();
    //dojo.style('panelSelection', 'right', '0px');
    //dojo.style('param', 'height', '380px');
    document.getElementById("param").style.height = '380px';
    //dojo.style('exp', 'display', 'none');
    document.getElementById("exp").style.display = 'none';
    //dojo.style('clp', 'display', 'block');
    document.getElementById("clp").style.display = 'block';
    //dojo.style('paramtit', 'height', '410px');
    document.getElementById("paramtit").style.height = '410px';
    return false;
}

function cancelHideSelection() {
    if (closetimer) {
        clearTimeout(closetimer);
        closetimer = null;
    }
}

function hideSelection() {
    closetimer = setTimeout(closeSelection, 500);
}

function closeSelection() {
    //dojo.style('panelSelection', 'right', '-300px');
    //dojo.style('panelSelection', 'width', '30px');
    //dojo.style('param', 'height', '0px');
    document.getElementById('param').style.height = '0px';
    //dojo.style('paramtit', 'height', '25px');
    document.getElementById('paramtit').style.height = '25px';

    //dojo.style('clp', 'display', 'none');
    document.getElementById('clp').style.display = 'none';

    //dojo.style('exp', 'display', 'block');
    document.getElementById('exp').style.display = 'block';
    return false;
}
function validateDate(strValue) {
    /************************************************
    DESCRIPTION: Validates that a string contains only
        valid dates with 2 digit month, 2 digit day,
        4 digit year. Date separator can be ., -, or /.
        Uses combination of regular expressions and
        string parsing to validate date.
        Ex. mm/dd/yyyy or mm-dd-yyyy or mm.dd.yyyy
    
    PARAMETERS:
       strValue - String to be tested for validity
    
    RETURNS:
       True if valid, otherwise false.
    
    REMARKS:
       Avoids some of the limitations of the Date.parse()
       method such as the date separator character.
    *************************************************/
    var objRegExp = /^\d{1,2}(\-|\/|\.)\d{1,2}\1\d{4}$/

    //check to see if in correct format
    if (!objRegExp.test(strValue))
        return false; //doesn't match pattern, bad date
    else {
        var strSeparator = strValue.substring(2, 3)
        var arrayDate = strValue.split(strSeparator);
        //create a lookup for months not equal to Feb.
        var arrayLookup = {
            '01': 31, '03': 31,
            '04': 30, '05': 31,
            '06': 30, '07': 31,
            '08': 31, '09': 30,
            '10': 31, '11': 30, '12': 31
        }
        var intDay = parseInt(arrayDate[1], 10);

        //check if month value and day value agree
        if (arrayLookup[arrayDate[0]] !== null) {
            if (intDay <= arrayLookup[arrayDate[0]] && intDay !== 0)
                return true; //found in lookup table, good date
        }

        //check for February (bugfix 20050322)
        //bugfix  for parseInt kevin
        //bugfix  biss year  O.Jp Voutat
        var intMonth = parseInt(arrayDate[0], 10);
        if (intMonth === 2) {
            var intYear = parseInt(arrayDate[2]);
            if (intDay > 0 && intDay < 29) {
                return true;
            }
            else if (intDay === 29) {
                if ((intYear % 4 === 0) && (intYear % 100 !== 0) ||
                    (intYear % 400 === 0)) {
                    // year div by 4 and ((not div by 100) or div by 400) ->ok
                    return true;
                }
            }
        }
    }
    return false; //any other values, bad date
}
function getDate(dt1) {
    var fr = dt1.split('/');
    var fm = fr[0];
    if (fm.substring(0, 1) === '0') fm = fm.substring(1);
    var fd = fr[1];
    if (fd.substring(0, 1) === '0') fd = fd.substring(1);
    var fdt = new Date(fr[2], fm, fd);
    return fdt;
}
function getData() {
    showBusy();
   // $('#GridView1').text(" ");
   // $("#divBottom").css("display", "block");
   // $("#divHide").css("display", "block");
   // $("#divShow").css("display", "none");
   //$("#imgResult").attr("title", "Click to close table.");
   //$("#btn1").click();
    //document.getElementById('GridView1').innerHTML = "";
    //dojo.style('divBottom', 'display', 'block');
    document.getElementById('divBottom').style.display = 'block';
    //dojo.style('divHide', 'display', 'block');
    document.getElementById('divHide').style.display = 'block';
    //dojo.style('divShow', 'display', 'none');
    document.getElementById('divShow').style.display = 'none';
    var gv1 = document.getElementById('gv1');
    if (gv1) {
        gv1.innerHTML = "";
    }
    var gv2 = document.getElementById('gv2');
    if (gv2) {
        gv2.innerHTML = "";
    }
    document.getElementById('btn1').click();
}
function dlclick() {
    document.getElementById('btn2').click();
}
function showRes() {
    //$("#divHide").css("display", "block");
    //$("#divShow").css("display", "none");
    //$("#imgShow").css("display", "none");
    //$("#divBottom").css("display", "block");
    //dojo.style('divBottom', 'display', 'block');
    document.getElementById('divBottom').style.display = 'block';
    //dojo.style('divHide', 'display', 'block');
    document.getElementById('divHide').style.display = 'block';
    //dojo.style('divShow', 'display', 'none');
    document.getElementById('divShow').style.display = 'none';
    //return false;
}
function hideRes() {
    //$("#divHide").css("display", "none" );
    //$("#divShow").css("display", "block");
    //$("#imgHide").css("display", "none");
    //$("#divBottom").css("display", "none");
    //dojo.style('divBottom', 'display', 'none');
    document.getElementById('divBottom').style.display = 'none';
    //dojo.style('divHide', 'display', 'none');
    document.getElementById('divHide').style.display = 'none';
    //dojo.style('divShow', 'display', 'block');
    document.getElementById('divShow').style.display = 'block';

}
function doclink(n, m) {
    window.open("https://permitting.sjrwmd.com/ep/#/prmtInfo?offclId=" + n + "&seqNo=" + m , "blank");
}
function doclinkp(n) {
    window.open("https://permitting.sjrwmd.com/ep/#/prmtInfo?offclId=" + n, "blank");
}
function doclink2(n) {
 
    window.open(n, "blank");
}
//function doclink2(n) {
//    window.open(n, "blank");
//}
function hr(t, r) {
   var tbl = document.getElementById("gv" + t);
    if (tbl) {
        var trs = tbl.getElementsByTagName("tr");
        for (i = 0; i < trs.length; i++) {
            if (i == r) {
               trs[i].style.backgroundColor = "#90ee90";
            } else {
                trs[i].style.backgroundColor = "#ffffff";
            }
        }

    }
}
function createProjectFolder(folderName) {
    var url = "https://www.arcgis.com/sharing/rest/content/users/yournameduserhere/createFolder";
    var folderParams = {
        folderName: folderName,
        title: folderName,
        f: "json",
        token: token
    };
    var encodedfolderParams = JSON_to_URLEncoded(folderParams);
    console.log(encodedfolderParams);

    var headers = {
        "Content-Type": "application/x-www-form-urlencoded"
    };

    // ArcGIS Maps SDK 5.x: load esri request module on demand ($arcgis.import replaces AMD require)
    $arcgis.import(["@arcgis/core/request.js"]).then(function (modules) {
        var esriRequest = modules[0];
        return esriRequest(url, {
            method: "post",
            headers: headers,
            body: encodedfolderParams,
            responseType: "json"
        });
    }).then(function (response) {
        // The requested data
        var geoJson = response.data;
        console.log(response);
    });

}
function isNumeric(value) {
    return /^-?\d+$/.test(value);
}