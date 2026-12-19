// Locked art keeps only the outer silhouette, without labels or identifying details.
export function gearIcon(item: 'F'|'W', owned = true) {
  const art = item==='F'
    ? '<path fill="#537da9" d="M4 11h5V4h2v7h13v3h3v13H4z"/><path fill="#9ddce2" d="M8 4h4v3H8zM6 13h19v12H6z"/><path fill="#152b46" d="M8 15h12v8H8z"/><path fill="#49debc" d="M8 19h3v-2h2v4h2v-3h2v2h3v1h-4v2h-4v-4h-1v2H8z"/><path fill="#ffad58" d="M21 15h3v3h-3zm0 5h3v3h-3z"/>'
    : '<path fill="#a96542" d="M6 6h20v22H6z"/><path fill="#ffd594" d="M7 5h18v20H7z"/><path fill="#709eb6" d="M11 4h10v5H11z"/><path fill="#563e43" d="M13 5h6v2h-6zM9 11h13v2H9zm0 4h6v2H9zm0 4h5v2H9z"/><path fill="#c74b36" d="M18 15h5v2h2v5h-2v2h-5v-2h-2v-5h2z"/><path fill="#fff1ba" d="M18 19h2v1h1v-2h2v3h-2v1h-2v-1h-1z"/>'
  const outline=item==='F' ? 'M4 11h5V7H8V4h4v3h-1v4h13v3h3v13H4z' : 'M6 6h1V5h4V4h10v1h4v1h1v22H6z'
  const image=owned ? art : '<path fill="#aaa" d="'+outline+'"/>'
  return '<svg class="gear-icon" aria-hidden="true" viewBox="0 0 32 32" shape-rendering="crispEdges"><rect width="32" height="32" rx="4" fill="'+(owned?'#101933':'#292929')+'"/>'+image+'</svg>'
}
