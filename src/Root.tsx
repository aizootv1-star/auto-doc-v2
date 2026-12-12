import React from 'react';
import { Composition } from 'remotion';
import { Main } from './Main';
import { buildDeterministicTimeline } from './engine/transitionUtils';
import beatsData from '../beats.json';
import type { BeatsDocument } from './types';

const doc = beatsData as BeatsDocument;
const timeline = buildDeterministicTimeline(doc.beats || [], Math.max(0, doc.transitionFrames ?? 12));
const fallbackFrames = timeline.length > 0 ? timeline[timeline.length - 1].end : 1;
const durationInFrames = Math.max(1, doc.totalFrames && doc.totalFrames > 0 ? doc.totalFrames : fallbackFrames);

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Main"
      component={Main}
      durationInFrames={durationInFrames}
      fps={doc.fps || 60}
      width={doc.width || 1920}
      height={doc.height || 1080}
      defaultProps={{ doc }}
    />
  );
};
