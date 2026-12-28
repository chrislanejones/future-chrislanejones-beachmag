// Christmas on the beach: on by itself from December 1 through December 25,
// Florida time, and off from the 26th. ?christmas=on shows it any day (the
// link in the "Christmas on the Beach" post), ?christmas=off hides it, and
// ?christmas=auto goes back to the calendar. A preview lasts for this tab.
// Resolved in the browser before paint so a cached page follows Florida time.
export const CHRISTMAS_SCRIPT = `(function(){
  var mode=new URLSearchParams(location.search).get("christmas");
  try {
    if(mode==="auto") sessionStorage.removeItem("christmas");
    else if(mode==="on"||mode==="off") sessionStorage.setItem("christmas",mode);
    else mode=sessionStorage.getItem("christmas");
  } catch {}
  var day=new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York"}).format(new Date()).slice(5);
  var season=day>="12-01"&&day<="12-25";
  document.documentElement.classList.toggle("christmas",mode==="on"||(mode!=="off"&&season));
})();`;
