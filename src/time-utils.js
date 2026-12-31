// Conversão compartilhada entre agenda e administração.
export const toMinutes=time=>{if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(time)))return NaN;const [h,m]=time.split(':').map(Number);return h*60+m;};
