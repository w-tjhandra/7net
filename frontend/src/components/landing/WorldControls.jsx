import { Camera, Volume2, VolumeX, X } from "lucide-react";
import { useSite } from "@/context/SiteContext";
import { setAudio } from "@/lib/audio";

const MODES = [["auto", "Auto"], ["siang", "Siang"], ["senja", "Senja"], ["malam", "Malam"]];

export const WorldControls = () => {
  const { todMode, setTodMode, photo, setPhoto, audioOn, setAudioOn } = useSite();
  const toggleAudio = () => { setAudio(!audioOn); setAudioOn(!audioOn); };
  return (
    <>
      <div data-ui className="fixed right-3 bottom-3 z-30 flex flex-col items-end gap-2 transition-opacity duration-300" data-testid="world-controls">
        <div className="hud-panel flex p-1" role="group" aria-label="Waktu di kota">
          {MODES.map(([k, label]) => (
            <button key={k} type="button" onClick={() => setTodMode(k)} aria-pressed={todMode === k}
              className={`px-2.5 py-1.5 rounded-md font-menu text-sm transition-colors ${todMode === k ? "bg-[#0B55DB] text-white" : "text-[#C9B8E8] hover:text-white"}`}
              data-testid={`tod-${k}-button`}>{label.toUpperCase()}</button>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setPhoto(true)} className="hud-panel p-2.5 text-white hover:text-[#00E5D4]" aria-label="Mode foto" data-testid="photo-mode-button"><Camera className="h-4 w-4" /></button>
          <button type="button" onClick={toggleAudio} className="hud-panel p-2.5 text-white hover:text-[#00E5D4]" aria-label={audioOn ? "Matikan musik" : "Nyalakan musik"} aria-pressed={audioOn} data-testid="audio-toggle-button">
            {audioOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>
      </div>
      {photo && (
        <button type="button" onClick={() => setPhoto(false)} className="fixed top-4 right-4 z-[60] hud-panel px-4 py-2 font-menu text-base text-white inline-flex items-center gap-2" data-testid="photo-mode-exit-button">
          <X className="h-4 w-4" /> KELUAR MODE FOTO
        </button>
      )}
    </>
  );
};
