import type React from 'react';
import type { OpuscarStyle } from '../../types';
import { ArcadeGame } from './ArcadeGame';
import { BoardSketch } from './BoardSketch';
import { CanvasArt } from './CanvasArt';
import type { FamilyProps } from './familyUtils';
import { InstrumentScan } from './InstrumentScan';
import { LightSignal } from './LightSignal';
import { Miniature3D } from './Miniature3D';
import { MotionPoster } from './MotionPoster';
import { PrintCraft } from './PrintCraft';
import { RetroTape } from './RetroTape';
import { TechnicalDiagram } from './TechnicalDiagram';
import { ToonComic } from './ToonComic';

export const STYLE_TO_FAMILY: Record<OpuscarStyle, React.FC<FamilyProps>> = {
  // Edit & Documentary (8)
  'caption-news': MotionPoster,
  newsreel: RetroTape,
  countdown: MotionPoster,
  'city-symphony': MotionPoster,
  'visual-investigation': InstrumentScan,
  'kino-montage': MotionPoster,
  telestrator: MotionPoster,
  'news-package': MotionPoster,

  // Painting & Illustration (5)
  'crayon-book': CanvasArt,
  watercolor: CanvasArt,
  impasto: CanvasArt,
  'urban-sketch': CanvasArt,
  'colored-pencil': CanvasArt,

  // Sketch & Board (7)
  'one-line': BoardSketch,
  whiteboard: BoardSketch,
  chalkboard: BoardSketch,
  sketchnote: BoardSketch,
  'stick-explainer': BoardSketch,
  'ipad-sketch': BoardSketch,
  'marker-paper': BoardSketch,

  // Traditional Crafts (7)
  'ink-wash': PrintCraft,
  'shadow-puppet': PrintCraft,
  ukiyoe: PrintCraft,
  'papercut-red': PrintCraft,
  'paper-lantern': PrintCraft,
  'stained-glass': PrintCraft,
  'gilded-illumination': PrintCraft,

  // Print & Printmaking (8)
  risograph: PrintCraft,
  'halftone-dossier': PrintCraft,
  woodcut: PrintCraft,
  engraving: PrintCraft,
  'silkscreen-poster': PrintCraft,
  'printed-long-take': PrintCraft,
  'pop-art': PrintCraft,
  'vintage-collage': PrintCraft,

  // Graphic & Type (8)
  'swiss-motion': MotionPoster,
  'spy-titles': MotionPoster,
  'art-deco': MotionPoster,
  'pictogram-motion': MotionPoster,
  'bauhaus-shapes': MotionPoster,
  'flat-space-explainer': MotionPoster,
  'text-flash-cuts': MotionPoster,
  'silhouette-rhythm': MotionPoster,

  // Line Diagrams (8)
  blueprint: TechnicalDiagram,
  'iso-infographic': TechnicalDiagram,
  teardown: TechnicalDiagram,
  'hardcore-info': TechnicalDiagram,
  'precise-mechanism': TechnicalDiagram,
  'instruction-manual': TechnicalDiagram,
  'pen-plotter': TechnicalDiagram,
  'assembly-line-diagram': TechnicalDiagram,

  // Cartoons (6)
  'rubber-hose': ToonComic,
  'cel-anime-80s': ToonComic,
  'scifi-toon': ToonComic,
  'midcentury-toon': ToonComic,
  'comic-history': ToonComic,
  'manga-panels': ToonComic,

  // Games (4)
  'pixel-rpg': ArcadeGame,
  'hd-2d': ArcadeGame,
  microgame: ArcadeGame,
  'game-show': ArcadeGame,

  // Film & Tape (5)
  'ascii-crt': RetroTape,
  'silent-film': RetroTape,
  backrooms: RetroTape,
  'scratch-film': RetroTape,
  'double-exposure': RetroTape,

  // Screens & Interfaces (6)
  'dark-keynote': MotionPoster,
  'living-screencast': ArcadeGame,
  'hologram-hud': LightSignal,
  'desktop-flythrough': TechnicalDiagram,
  'spreadsheet-film': TechnicalDiagram,
  'one-bit-dither': RetroTape,

  // Light & Lines (5)
  'circuit-board': LightSignal,
  'firefly-pointillism': LightSignal,
  'flow-field': LightSignal,
  'oscilloscope-math': LightSignal,
  'neon-tubes': LightSignal,

  // 3D & Miniature (8)
  'brick-toy': Miniature3D,
  'paper-popup': Miniature3D,
  'tilt-shift': Miniature3D,
  'lowpoly-island': Miniature3D,
  'glass-product': Miniature3D,
  'memphis-diorama': Miniature3D,
  'isometric-picture-book': Miniature3D,
  'crayon-world': Miniature3D,

  // Instruments & Evidence (8)
  'satellite-briefing': InstrumentScan,
  'briefing-board': InstrumentScan,
  'lidar-survey': InstrumentScan,
  microscope: InstrumentScan,
  'archive-lighttable': InstrumentScan,
  'security-xray': InstrumentScan,
  'dark-documentary': InstrumentScan,
  'thermal-camera': InstrumentScan,

  // Data & Maps (6)
  dataviz: MotionPoster,
  'white-model': Miniature3D,
  'data-physical': Miniature3D,
  'transit-map': Miniature3D,
  'map-explainer': Miniature3D,
  'pip-simulation': Miniature3D,
};

export {
  ArcadeGame,
  BoardSketch,
  CanvasArt,
  InstrumentScan,
  LightSignal,
  Miniature3D,
  MotionPoster,
  PrintCraft,
  RetroTape,
  TechnicalDiagram,
  ToonComic,
};
