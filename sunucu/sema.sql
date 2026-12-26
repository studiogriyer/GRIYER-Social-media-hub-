-- GRIYER Social Media Hub · D1 şeması. Cloudflare D1 konsoluna yapıştırıp çalıştırın; tekrar çalıştırmak zararsızdır.
CREATE TABLE IF NOT EXISTS kayit (
  tur TEXT NOT NULL,
  id TEXT NOT NULL,
  marka TEXT,
  veri TEXT NOT NULL,
  guncel TEXT NOT NULL,
  PRIMARY KEY (tur, id)
);
CREATE INDEX IF NOT EXISTS kayit_marka ON kayit (tur, marka);
