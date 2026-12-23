// The build bounds all runtime requests. A launch can disable but never restore stripped modules.
const Included=Object.freeze(GT_BUILD);
const off=new Set(new URLSearchParams(location.search).getAll('off').flatMap(s=>s.split(',')).map(k=>k.trim()));
const Features=Object.freeze(Object.fromEntries(Object.keys(Included).map(k=>[
 k,Included[k]&&!off.has(k)&&window.GodtideOptions?.[k]!==false
])));

export { Features, Included };
