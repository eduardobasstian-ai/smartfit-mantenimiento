/* Network country controls the flag. UI language is a separate preference. */
window.SoftWorldRegion = (() => {
  const embeddedFlags={"world":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjOTRhM2I4IiBzdHJva2Utd2lkdGg9IjEuNiI+PGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTAiLz48ZWxsaXBzZSBjeD0iMTIiIGN5PSIxMiIgcng9IjQiIHJ5PSIxMCIvPjxwYXRoIGQ9Ik0yIDEyaDIwTTQgNmgxNk00IDE4aDE2Ii8+PC9zdmc+Cg==","cl":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMCAyMCI+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTAgMGgzMHYyMEgweiIvPjxwYXRoIGZpbGw9IiNkNTJiMWUiIGQ9Ik0wIDEwaDMwdjEwSDB6Ii8+PHBhdGggZmlsbD0iIzAwMzlhNiIgZD0iTTAgMGgxMHYxMEgweiIvPjxwYXRoIGZpbGw9IiNmZmYiIGQ9Im01IDEuNS44MiAyLjUyaDIuNjVMNi4zMyA1LjU4bC44MiAyLjUyTDUgNi41NCAyLjg1IDguMWwuODItMi41Mi0yLjE0LTEuNTZoMi42NXoiLz48L3N2Zz4K","ar":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMCAyMCI+PHBhdGggZmlsbD0iIzc0YWNkZiIgZD0iTTAgMGgzMHYyMEgweiIvPjxwYXRoIGZpbGw9IiNmZmYiIGQ9Ik0wIDYuNjdoMzB2Ni42NkgweiIvPjxnIGZpbGw9IiNmNmI0MGUiIHN0cm9rZT0iI2MxOGExMyIgc3Ryb2tlLXdpZHRoPSIuMyI+PHBhdGggZD0ibTE1IDcgLjQgMS40IDEtMS0uMiAxLjQgMS41LS4yLTEgMSAxLjQuNC0xLjQuNCAxIDEtMS41LS4yLjIgMS40LTEtMUwxNSAxM2wtLjQtMS40LTEgMSAuMi0xLjQtMS41LjIgMS0xLTEuNC0uNCAxLjQtLjQtMS0xIDEuNS4yLS4yLTEuNCAxIDF6Ii8+PGNpcmNsZSBjeD0iMTUiIGN5PSIxMCIgcj0iMS4xIi8+PC9nPjwvc3ZnPgo=","br":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMCAyMCI+PHBhdGggZmlsbD0iIzAwOTczOSIgZD0iTTAgMGgzMHYyMEgweiIvPjxwYXRoIGZpbGw9IiNmZmRmMDAiIGQ9Im0xNSAyIDEyIDgtMTIgOEwzIDEweiIvPjxjaXJjbGUgY3g9IjE1IiBjeT0iMTAiIHI9IjUiIGZpbGw9IiMwMDI3NzYiLz48cGF0aCBmaWxsPSJub25lIiBzdHJva2U9IiNmZmYiIHN0cm9rZS13aWR0aD0iMS4xIiBkPSJNMTAgOC4zcTUtMSAxMCAzLjMiLz48ZyBmaWxsPSIjZmZmIj48Y2lyY2xlIGN4PSIxMyIgY3k9IjEyIiByPSIuMzUiLz48Y2lyY2xlIGN4PSIxNiIgY3k9IjEzIiByPSIuMzUiLz48Y2lyY2xlIGN4PSIxOCIgY3k9IjExIiByPSIuMyIvPjwvZz48L3N2Zz4K","fr":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMCAyMCI+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTAgMGgzMHYyMEgweiIvPjxwYXRoIGZpbGw9IiMwMDIzOTUiIGQ9Ik0wIDBoMTB2MjBIMHoiLz48cGF0aCBmaWxsPSIjZWQyOTM5IiBkPSJNMjAgMGgxMHYyMEgyMHoiLz48L3N2Zz4K","gb":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMCAyMCI+PHBhdGggZmlsbD0iIzAxMjE2OSIgZD0iTTAgMGgzMHYyMEgweiIvPjxwYXRoIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSI1IiBkPSJtMCAwIDMwIDIwTTMwIDAgMCAyMCIvPjxwYXRoIHN0cm9rZT0iI2M4MTAyZSIgc3Ryb2tlLXdpZHRoPSIyIiBkPSJtMCAwIDMwIDIwTTMwIDAgMCAyMCIvPjxwYXRoIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSI3IiBkPSJNMTUgMHYyME0wIDEwaDMwIi8+PHBhdGggc3Ryb2tlPSIjYzgxMDJlIiBzdHJva2Utd2lkdGg9IjQiIGQ9Ik0xNSAwdjIwTTAgMTBoMzAiLz48L3N2Zz4K"};
  let country = '';
  let lastAttempt = 0;
  let pending;
  function countryName(code) {
    if (!code) return 'País sin confirmar';
    return new Intl.DisplayNames([document.documentElement.lang || 'es'], {type:'region'}).of(code);
  }
  function flagSource() {
    if (!country) return embeddedFlags.world;
    if (window.location.protocol === 'catalogo:') {
      return new URL('Menu_Lateral_SoftWorld/flags/' + country.toLowerCase() + '.svg', window.location.href).href;
    }
    if (['CL','AR','BR','FR','GB'].includes(country)) return embeddedFlags[country.toLowerCase()];
    return 'https://flagcdn.com/w40/' + country.toLowerCase() + '.png';
  }
  function updateFlags() {
    document.querySelectorAll('[data-language-flag]').forEach(flag => {
      const source = flagSource();
      if (flag.getAttribute('src') !== source) flag.src = source;
      flag.title = countryName(country);
      flag.onerror = () => {
        flag.onerror = null;
        flag.src = embeddedFlags.world;
      };
    });
  }
  async function detect(force = false) {
    if (pending) return pending;
    if (!force && Date.now() - lastAttempt < 60000) return;
    lastAttempt = Date.now();
    pending = (async () => {
      let detected = '';
      try {
        const response = await fetch('https://api.country.is/', {
          credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer',
          signal:AbortSignal.timeout(4000)
        });
        if (!response.ok) throw new Error('country-unavailable');
        const result = await response.json();
        if (/^[A-Z]{2}$/.test(result.country)) detected = result.country;
      } catch {}
      country = detected;
      updateFlags();
      window.dispatchEvent(new CustomEvent('softworld:countrychange', {detail:{country}}));
    })();
    try { await pending; } finally { pending = null; }
  }
  window.addEventListener('online', () => detect(true));
  window.addEventListener('focus', () => detect());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') detect();
  });
  detect();
  return {detect, updateFlags, flagSource, countryName, get country(){return country}};
})();
