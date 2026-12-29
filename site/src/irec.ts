// The I-REC price shown on the website and in the app. Change it in
// content/irec.json. It is a sample from a public market report, not an offer.
import price from "../content/irec.json";

/** One certificate stands for 1,000 kWh (1 MWh) of solar. */
export const CERT_KWH = 1000;
export const irec = {
  ...price,
  /** RM for each kWh of solar. */
  perKwh: (price.usdPerMwh * price.myrPerUsd) / CERT_KWH,
  /** RM for one certificate. */
  perCert: price.usdPerMwh * price.myrPerUsd,
};
/** Money to the sen, for prices and small values. */
export const sen = (v: number, digits = 2) => "RM\u00a0" + v.toLocaleString("en-MY", { minimumFractionDigits: digits, maximumFractionDigits: digits });
