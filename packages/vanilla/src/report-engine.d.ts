/** Internal declarations for the original data-only report implementation. */
export function createExcel(options:object):Promise<Uint8Array>;
export function createPdf(options:object):Promise<Uint8Array>;
export function saveExcel(options:object):Promise<Uint8Array>;
export function savePdf(options:object):Promise<Uint8Array>;
