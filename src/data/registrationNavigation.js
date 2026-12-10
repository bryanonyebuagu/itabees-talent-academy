const base='https://registration.invalid';
export function safeReturnPath(value,fallback='/dashboard') {
 if(typeof value!=='string'||value.length>2048||!value.startsWith('/')||value.startsWith('//')||[...value].some(char=>char.charCodeAt(0)<=32||char.charCodeAt(0)===92))return fallback;
 try{const url=new URL(value,base);if(url.origin!==base||!/^\/(programs(?:\/|$)|apply(?:\/|$)|checkout(?:\/|$)|register(?:\/|$)|dashboard(?:\/|$))/.test(url.pathname))return fallback;return url.pathname+url.search+url.hash;}catch{return fallback;}
}
export function memberReturnPath(value){const url=new URL(safeReturnPath(value),base);url.searchParams.delete('rates');return url.pathname+url.search+url.hash;}
export function accessPath(path,next){const target=safeReturnPath(next,'');return target?`${path}?next=${encodeURIComponent(memberReturnPath(target))}`:path;}
export function programLoginPath(location){const target=safeReturnPath(location.pathname+location.search+location.hash,'');return accessPath('/login',target);}
