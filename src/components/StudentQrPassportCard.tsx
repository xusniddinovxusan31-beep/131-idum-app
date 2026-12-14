import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { QrCode, Download, ShieldCheck, X, CheckCircle2, Sparkles } from 'lucide-react';
import { UserAccount } from '../types/school';

interface StudentQrPassportCardProps {
  profile: UserAccount;
  averageScore: number;
  totalCoins: number;
  orderNumber?: number;
  certificatesCount: number;
  homeroomTeacherName?: string;
  academicYear?: string;
  room?: string;
}

export const StudentQrPassportCard: React.FC<StudentQrPassportCardProps> = ({
  profile,
  averageScore,
  totalCoins,
  orderNumber,
  certificatesCount,
  homeroomTeacherName,
  academicYear,
  room,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [showVerifyModal, setShowVerifyModal] = useState(false);

  const digitalPassCode = useMemo(() => {
    const clsPart = (profile.className || 'IDUM').replace(/\s+/g, '').toUpperCase();
    const uidPart = (profile.uid || '000000').slice(0, 6).toUpperCase();
    return `IDUM131-${clsPart}-${uidPart}`;
  }, [profile.className, profile.uid]);

  const qrPayload = useMemo(
    () =>
      JSON.stringify({
        school: '131-IDUM',
        passCode: digitalPassCode,
        uid: profile.uid,
        name: `${profile.firstName} ${profile.lastName}`.trim(),
        className: profile.className || '-',
        orderNumber: orderNumber || null,
        status: profile.status,
      }),
    [digitalPassCode, profile.uid, profile.firstName, profile.lastName, profile.className, profile.status, orderNumber]
  );

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrPayload, {
      width: 220,
      margin: 2,
      color: {
        dark: '#0A1E3D',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [qrPayload]);

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `${digitalPassCode}-qr-pasport.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="bg-[#0A1E3D] text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F2BA1D]">
              <QrCode className="w-3.5 h-3.5" />
              <span>131-IDUM · O‘quvchi pasporti (Raqamli QR ID)</span>
            </div>
            <h3 className="text-lg font-extrabold mt-0.5">
              {profile.lastName} {profile.firstName}
            </h3>
            <p className="text-xs text-slate-300 font-mono-num mt-0.5">
              {profile.className || 'Sinf'} · Raqamli ID: {digitalPassCode}
              {orderNumber ? ` · Ro‘yxat №${orderNumber}` : ''}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F2BA1D]/15 border border-[#F2BA1D]/40 text-[#F2BA1D] text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Tasdiqlangan QR Pasport
          </span>
        </div>

        <div className="p-5 grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-6 items-center">
          <div className="flex flex-col items-center">
            <div className="p-3 rounded-xl border-2 border-[#0A1E3D]/15 bg-white shadow-inner">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`${profile.firstName} ${profile.lastName} shaxsiy QR pasporti`}
                  className="w-44 h-44 object-contain"
                />
              ) : (
                <div className="w-44 h-44 flex items-center justify-center bg-slate-50 text-slate-400 text-xs">
                  QR yaratilmoqda...
                </div>
              )}
            </div>
            <span className="text-[11px] font-mono-num font-bold text-[#0A1E3D] mt-2">
              {digitalPassCode}
            </span>
            <span className="text-[11px] text-slate-500 mt-0.5 text-center">
              Darvoza · Kutubxona · Tadbir skaneri uchun
            </span>
          </div>

          <div className="space-y-4">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs">
              <div className="flex justify-between gap-2 py-1 border-b border-slate-200/60">
                <dt className="text-slate-500">F.I.O.</dt>
                <dd className="font-bold text-slate-900 text-right">
                  {profile.lastName} {profile.firstName}
                </dd>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-slate-200/60">
                <dt className="text-slate-500">Sinf / Tartib №</dt>
                <dd className="font-mono-num font-bold text-slate-900 text-right">
                  {profile.className || '—'} {orderNumber ? `· №${orderNumber}` : ''}
                </dd>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-slate-200/60 sm:border-b-0">
                <dt className="text-slate-500">Sinf rahbari</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {homeroomTeacherName || 'Belgilanmagan'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 py-1">
                <dt className="text-slate-500">O‘quv yili · Xona</dt>
                <dd className="font-mono-num font-semibold text-slate-900 text-right">
                  {academicYear || '2026-2027'} · {room || 'Belgilanmagan'}
                </dd>
              </div>
            </dl>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <p className="text-[11px] font-semibold text-slate-500">O‘rtacha ball</p>
                <p className="text-lg font-extrabold text-[#0A1E3D] font-mono-num mt-0.5">
                  {averageScore.toFixed(2)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80">
                <p className="text-[11px] font-semibold text-amber-800">IDUM Coin</p>
                <p className="text-lg font-extrabold text-amber-900 font-mono-num mt-0.5">
                  {totalCoins}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <p className="text-[11px] font-semibold text-slate-500">Yutuqlar</p>
                <p className="text-lg font-extrabold text-[#0A1E3D] font-mono-num mt-0.5">
                  {certificatesCount}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleDownloadQr}
                disabled={!qrDataUrl}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0A1E3D] hover:bg-[#132d59] text-white text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5 text-[#F2BA1D]" />
                QR pasportni yuklab olish
              </button>
              <button
                type="button"
                onClick={() => setShowVerifyModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#0A1E3D]" />
                Navbatchi skaner ko‘rinishi
              </button>
            </div>
          </div>
        </div>
      </div>

      {showVerifyModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden">
            <div className="bg-[#0A1E3D] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <h4 className="font-bold text-sm">QR Pasport Tekshiruvi (Darvoza / Kutubxona)</h4>
              </div>
              <button
                type="button"
                onClick={() => setShowVerifyModal(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-4">
                {qrDataUrl && (
                  <img
                    src={qrDataUrl}
                    alt="QR"
                    className="w-24 h-24 rounded-lg border border-slate-200 shrink-0"
                  />
                )}
                <div>
                  <span className="inline-block px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800">
                    FAOL O‘QUVCHI
                  </span>
                  <h5 className="text-base font-extrabold text-[#0A1E3D] mt-1">
                    {profile.firstName} {profile.lastName}
                  </h5>
                  <p className="text-xs text-slate-600 font-mono-num">
                    Sinf: {profile.className || '-'} · {digitalPassCode}
                  </p>
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 space-y-1 font-mono-num">
                <div className="flex justify-between">
                  <span>Maktab:</span>
                  <span className="font-bold text-slate-900">131-IDUM</span>
                </div>
                <div className="flex justify-between">
                  <span>O‘rtacha ball:</span>
                  <span className="font-bold text-slate-900">{averageScore.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>IDUM Coin balansi:</span>
                  <span className="font-bold text-slate-900">{totalCoins} Coin</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowVerifyModal(false)}
                className="w-full py-2.5 rounded-lg bg-[#0A1E3D] text-white text-xs font-bold hover:bg-[#132d59]"
              >
                Yopish
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
