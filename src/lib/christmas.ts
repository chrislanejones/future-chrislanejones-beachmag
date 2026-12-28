// Christmas on the beach: on by itself all December, Florida time, and
// down on January 1. ?christmas=on shows it any day (the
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
  var december=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",month:"numeric"}).format(new Date())==="12";
  document.documentElement.classList.toggle("christmas",mode==="on"||(mode!=="off"&&december));
})();`;
