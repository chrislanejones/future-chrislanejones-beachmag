// Resolve in the browser before paint so a cached page follows Florida time.
// A preview lasts for this tab. ?christmas=auto restores the calendar.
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
