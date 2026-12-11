import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { shareUrl } from '../lib/treeApi';

interface ShareModalProps {
  shareId: string;
  title: string;
  onStopSharing: () => Promise<void>;
  onClose: () => void;
}

const ShareModal: React.FC<ShareModalProps> = ({ shareId, title, onStopSharing, onClose }) => {
  const link = shareUrl(shareId);
  const [qr, setQr] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [stopping, setStopping] = useState(false);

  useEffect(() => {
    QRCode.toDataURL(link, { width: 480, margin: 2, color: { dark: '#0b1220', light: '#ffffff' } })
      .then(setQr)
      .catch((e) => console.error('QR error', e));
  }, [link]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this link:', link);
    }
  };

  const stop = async () => {
    if (!window.confirm('Stop sharing? The current link and QR code will stop working.')) return;
    setStopping(true);
    try {
      await onStopSharing();
      onClose();
    } finally {
      setStopping(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-[#0b1220] border border-white/10 rounded-3xl p-6 w-full max-w-sm text-white shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-3 right-4 text-white/40 hover:text-white text-2xl" aria-label="Close">×</button>
        <h2 className="text-xl font-bold mb-1">Share your tree 🎄</h2>
        <p className="text-white/50 text-xs mb-5">Anyone with this link or QR code can view “{title}”. They can't edit it.</p>

        <div className="bg-white rounded-2xl p-3 flex items-center justify-center mb-4 aspect-square">
          {qr ? <img src={qr} alt="QR code for the tree link" className="w-full h-full" /> : <span className="text-slate-400 text-sm">Making QR code…</span>}
        </div>

        <div className="flex gap-2 mb-3">
          <input readOnly value={link} className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white/80" onFocus={(e) => e.target.select()} />
          <button onClick={copy} className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-4 rounded-xl text-xs">
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>

        <div className="flex gap-2">
          {qr && (
            <a href={qr} download="christmas-tree-qr.png" className="flex-1 text-center bg-white/10 hover:bg-white/20 rounded-xl py-2 text-xs font-semibold">
              Download QR
            </a>
          )}
          <a href={link} target="_blank" rel="noreferrer" className="flex-1 text-center bg-white/10 hover:bg-white/20 rounded-xl py-2 text-xs font-semibold">
            Open link
          </a>
        </div>

        <button onClick={stop} disabled={stopping} className="mt-4 w-full text-[11px] text-red-300/80 hover:text-red-300 disabled:opacity-50">
          {stopping ? 'Stopping…' : 'Stop sharing (turn off this link)'}
        </button>
      </div>
    </div>
  );
};

export default ShareModal;
