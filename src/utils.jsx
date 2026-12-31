export const values = e => { e.preventDefault(); return Object.fromEntries(new FormData(e.target)); };
export const when = d => new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
export const Field = ({ label, ...p }) => <label>{label}<input required {...p} /></label>;
