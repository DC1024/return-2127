export function gearIcon(item: 'F'|'W'|'E', owned = true) {
 const art=item==='F'?'<path fill="#53a" d="M4 11h5V4h2v7h13v3h3v13H4z"/>':item==='W'?'<path fill="#a65" d="M6 6h20v22H6z"/><path fill="#ffd594" d="M7 5h18v20H7z"/>':'<circle cx="16" cy="16" r="10" fill="#5b8ca6"/><path d="M9 16h14M16 9v14" stroke="#ffd27b" stroke-width="2"/>'
 const outline=item==='F'?'M4 11h5V4h4v7h13v3h3v13H4z':item==='W'?'M6 6h20v22H6z':'M6 16a10 10 0 1 0 20 0 10 10 0 1 0-20 0z'
 const image=owned?art:'<path fill="#aaa" d="'+outline+'"/>'
 return '<svg class="gear-icon" aria-hidden="true" viewBox="0 0 32 32"><rect width="32" height="32" rx="4" fill="'+(owned?'#101933':'#292929')+'"/>'+image+'</svg>'
}
