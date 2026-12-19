const warning = '我的呼号被抄进了拦截名单。'

// Escape result text before inserting the one trusted, presentation-only tag.
// Departure can append text to a prior log entry without adding a new warning.
export function resultHTML(text: string, cause = '') {
  const escaped = text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  return cause.includes('T')
    ? escaped.replace(warning, '<strong class="intercept-warning">' + warning + '</strong>')
    : escaped
}
