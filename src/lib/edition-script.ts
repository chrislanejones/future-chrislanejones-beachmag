import { VICE_DAY, VICE_END, VICE_ZONE } from "./vice-day";

/**
 * Which edition the site wears. Only one is ever on:
 *
 *   vice       Beach City, 11-19-2026 to 6 AM on the 20th
 *   christmas  all of every December
 *   newyear    January 1 to 3, 2027 (this window only: the art says 2027)
 *   regular    the rest of the year
 *
 * All on Florida time. ?vice=, ?christmas= and ?newyear= each take:
 *
 *   on    show that edition for the rest of this tab, in place of any other preview
 *   off   hide that edition only
 *   auto  drop the previews and go back to the calendar
 */
export type Edition = "regular" | "vice" | "christmas" | "newyear";
export type SeasonalEdition = Exclude<Edition, "regular">;
export type EditionMode = "on" | "off" | "auto";

/** Midnight on January 1 and on January 4, Eastern. */
export const NEW_YEAR_START = "2027-01-01T05:00:00Z";
export const NEW_YEAR_END = "2027-01-04T05:00:00Z";

/** What the <head> script leaves on window for src/lib/edition.ts. */
export type EditionSwitch = {
  /** Today's edition by the calendar alone. */
  calendar: () => Edition;
  /** Works out the edition, puts its class on <html>, and returns it. */
  resolve: () => Edition;
  /** What a ?name=mode link does, without the link. */
  set: (name: SeasonalEdition, mode: EditionMode) => void;
  /** The edition being previewed, whatever the date. */
  preview: () => SeasonalEdition | null;
};

/**
 * Runs in <head> before first paint (layout.tsx), so a page cached before
 * midnight still wears the right edition after it, and never flashes another.
 * Choices are kept in memory too, so previews work when storage is blocked.
 */
export const EDITION_SCRIPT = `(function(){
  var names=["vice","christmas","newyear"],modes={};
  function set(name,mode){
    if(mode!=="off") names.forEach(function(other){if(modes[other]==="on")save(other,null)});
    save(name,mode==="auto"?null:mode);
  }
  function save(name,mode){
    modes[name]=mode;
    try{mode?sessionStorage.setItem(name,mode):sessionStorage.removeItem(name)}catch(e){}
  }
  function calendar(){
    var now=new Date(),t=now.getTime();
    var day=new Intl.DateTimeFormat("en-CA",{timeZone:${JSON.stringify(VICE_ZONE)},year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
    if(modes.vice!=="off"&&day>=${JSON.stringify(VICE_DAY)}&&t<Date.parse(${JSON.stringify(VICE_END)})) return "vice";
    if(modes.christmas!=="off"&&day.slice(5,7)==="12") return "christmas";
    if(modes.newyear!=="off"&&t>=Date.parse(${JSON.stringify(NEW_YEAR_START)})&&t<Date.parse(${JSON.stringify(NEW_YEAR_END)})) return "newyear";
    return "regular";
  }
  function preview(){return names.filter(function(name){return modes[name]==="on"})[0]||null}
  function resolve(){
    var edition=preview()||calendar();
    names.forEach(function(name){document.documentElement.classList.toggle(name,name===edition)});
    return edition;
  }
  names.forEach(function(name){try{modes[name]=sessionStorage.getItem(name)}catch(e){}});
  var query=new URLSearchParams(location.search);
  names.forEach(function(name){
    var mode=query.get(name);
    if(mode==="on"||mode==="off"||mode==="auto") set(name,mode);
  });
  window.beachEdition={calendar:calendar,resolve:resolve,set:set,preview:preview};
  resolve();
})();`;
