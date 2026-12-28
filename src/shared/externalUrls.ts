const ALLOWED_EXTERNAL_URLS = [
  "https://github.com/kauredo/basketball-video-analyzer",
  "https://basketballvideoanalyzer.com",
  "https://ko-fi.com/kauredo",
  "https://www.basketballstatsapp.com",
];

export const isAllowedExternalUrl = (url: string): boolean =>
  ALLOWED_EXTERNAL_URLS.some(allowed => url === allowed || url.startsWith(allowed + "/"));
