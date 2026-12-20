const paths=[
'<circle cx="16" cy="16" r="10" fill="#2d79a8"/><path d="M8 20q8-8 16 0" stroke="#ffb65b" stroke-width="2"/>',
'<path d="M6 9h20v14H6z" fill="#b27a45"/><path d="M9 12h14M9 16h10M9 20h7" stroke="#ffe3a2" stroke-width="2"/>',
'<path d="M5 23 16 6l11 17z" fill="#467aa0"/><path d="M16 10v10" stroke="#ffd27b" stroke-width="2"/>',
'<path d="M5 8h22v16H5z" fill="#536f9c"/><path d="M8 12h16M8 17h12" stroke="#ffb65b" stroke-width="2"/>',
'<path d="M7 7h18v18H7z" fill="#8a674c"/><path d="M10 12h12M10 17h12M10 21h8" stroke="#e7d7a4" stroke-width="2"/>',
'<path d="M6 20q10-16 20 0" fill="none" stroke="#64b9cf" stroke-width="3"/><circle cx="16" cy="12" r="4" fill="#ffb65b"/>',
'<path d="M8 23 16 5l8 18z" fill="#536f9c"/><path d="M16 9v10M12 16h8" stroke="#ffb65b" stroke-width="2"/>'
] as const
export function achievementIcon(i:number,owned:boolean) {
 const c=owned?'#101933':'#292929', opacity=owned?'1':'.45'
 return '<svg class="achievement-icon" aria-hidden="true" viewBox="0 0 32 32" style="opacity:'+opacity+'"><rect width="32" height="32" rx="4" fill="'+c+'"/><g>'+paths[i]+'</g></svg>'
}
