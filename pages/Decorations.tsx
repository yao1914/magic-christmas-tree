
import React from 'react';
import { Link } from 'react-router-dom';
import { compressImage } from '../utils/image';

interface DecorationsProps {
  store: any;
}

const Decorations: React.FC<DecorationsProps> = ({ store }) => {
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    for (const file of Array.from(files)) {
      if (file.size > 15 * 1024 * 1024) {
        alert(`File ${file.name} is too large! Skipping.`);
        continue;
      }
      try {
        // Shrink to max 1024px so it saves and loads quickly.
        store.addPhoto(await compressImage(file));
      } catch (err) {
        alert(`Could not read ${file.name}.`);
      }
    }
    e.target.value = '';
  };

  return (
    <div className="min-h-screen pt-24 px-4 pb-10 bg-[#050b1a] overflow-y-auto">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/10 shadow-2xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
            <div>
              <h2 className="text-3xl font-bold text-white mb-2 tracking-tight">Add Your Photos</h2>
              <p className="text-white/60 text-sm">Upload photos to hang as decorations on your tree.</p>
              <label className="block mt-4 text-xs text-white/50 uppercase font-bold tracking-wider mb-1">Tree name</label>
              <input
                value={store.title}
                onChange={(e) => store.setTitle(e.target.value)}
                maxLength={60}
                placeholder="My Christmas Tree"
                className="w-full md:w-64 bg-white/5 rounded-xl border border-white/10 px-3 py-2 text-sm text-white focus:outline-none focus:border-yellow-500/50"
              />
            </div>

            <div className="relative">
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <button className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-8 py-3 rounded-full shadow-lg transition-transform active:scale-95 flex items-center gap-2 w-full justify-center">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                </svg>
                Upload Photo
              </button>
            </div>

            {/* Photo Rotation Control */}
            <div className="bg-white/10 rounded-2xl p-4 border border-white/5">
              <label className="text-xs text-white/50 uppercase font-bold tracking-wider mb-2 block">
                Adjust Photo Rotation: {Math.round((store.photoRotation || 0) * (180 / Math.PI))}&deg;
              </label>
              <input
                type="range"
                min="0"
                max="360"
                value={(store.photoRotation || 0) * (180 / Math.PI)}
                onChange={(e) => store.setPhotoRotation(parseFloat(e.target.value) * (Math.PI / 180))}
                className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-yellow-500"
              />
              <div className="flex justify-between text-[10px] text-white/30 mt-1">
                <span>0&deg;</span>
                <span>180&deg;</span>
                <span>360&deg;</span>
              </div>
            </div>

            {/* Photo Scale Control */}
            <div className="bg-white/10 rounded-2xl p-4 border border-white/5">
              <label className="text-xs text-white/50 uppercase font-bold tracking-wider mb-2 block">
                Adjust Photo Size: {(store.photoScale || 1).toFixed(1)}x
              </label>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value={store.photoScale || 1.0}
                onChange={(e) => store.setPhotoScale(parseFloat(e.target.value))}
                className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-yellow-500"
              />
              <div className="flex justify-between text-[10px] text-white/30 mt-1">
                <span>0.5x</span>
                <span>1.0x</span>
                <span>2.0x</span>
              </div>
            </div>

            {/* Letter Writing Section */}
            <div className="bg-white/10 rounded-2xl p-4 border border-white/5">
              <label className="text-xs text-white/50 uppercase font-bold tracking-wider mb-2 block flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                Write a Secret Letter
              </label>
              <textarea
                value={store.letterContent || ""}
                onChange={(e) => store.setLetterContent(e.target.value)}
                maxLength={5000}
                placeholder="Write a message to attach to the tree..."
                className="w-full h-24 bg-white/5 rounded-xl border border-white/10 p-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-yellow-500/50 transition-colors resize-none"
              />
              <div className="text-[10px] text-white/30 mt-2 text-right">
                {store.letterContent ? "Letter attached! 💌" : "No letter attached"}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {store.photos.map((photo: any) => (
              <div key={photo.id} className="relative aspect-square rounded-2xl overflow-hidden group border border-white/10">
                <img src={photo.url} className="w-full h-full object-cover" alt="decoration" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <button
                    onClick={() => store.removePhoto(photo.id)}
                    className="bg-red-500 hover:bg-red-600 p-2 rounded-full text-white transition-transform active:scale-90"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
            {store.photos.length === 0 && (
              <div className="col-span-full py-12 text-center text-white/30 border-2 border-dashed border-white/10 rounded-2xl">
                No photos added yet. Upload some holiday memories!
              </div>
            )}
          </div>

          <div className="mt-12 flex justify-center">
            <Link
              to="/"
              className="text-white/60 hover:text-white flex items-center gap-2 transition-colors font-medium"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
              </svg>
              Back to Tree
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Decorations;
