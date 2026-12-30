/** Whether this page is shown inside another one. */
export const isInFrame = (): boolean => window.top !== window.self;
