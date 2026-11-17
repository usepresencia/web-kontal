import type { ToasterRef } from './toast-provider';

let toastShow: ToasterRef['show'] | null = null;

export function setToastShow(fn: ToasterRef['show'] | null): void {
    toastShow = fn;
}

export function getToastShow(): ToasterRef['show'] | null {
    return toastShow;
}
