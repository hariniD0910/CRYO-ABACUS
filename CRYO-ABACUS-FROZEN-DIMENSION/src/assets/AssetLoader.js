/**
 * Asset Loader
 * Central registry and preloader for images, audio, and data files.
 */
export class AssetLoader {
  constructor() {
    this.images = new Map();
    this.audio = new Map();
  }

  async loadManifest(manifest = { images: [], audio: [] }) {
    const imagePromises = (manifest.images || []).map((item) =>
      this.loadImage(item.key, item.src)
    );
    const audioPromises = (manifest.audio || []).map((item) =>
      this.loadAudio(item.key, item.src)
    );

    await Promise.all([...imagePromises, ...audioPromises]);
  }

  loadImage(key, src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.images.set(key, img);
        resolve(img);
      };
      img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
      img.src = src;
    });
  }

  loadAudio(key, src) {
    return new Promise((resolve, reject) => {
      const audio = new Audio();
      audio.oncanplaythrough = () => {
        this.audio.set(key, audio);
        resolve(audio);
      };
      audio.onerror = () => reject(new Error(`Failed to load audio: ${src}`));
      audio.src = src;
    });
  }
}
