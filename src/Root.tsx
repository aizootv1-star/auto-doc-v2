import React from 'react';
import { Composition } from 'remotion';
import { Main } from './Main';
import beatsData from '../beats.json';
import type { BeatsDocument } from './types';

const doc = beatsData as BeatsDocument;

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Main"
      component={Main}
      durationInFrames={Math.max(1, doc.totalFrames ?? 0)}
      fps={doc.fps || 60}
      width={doc.width || 1920}
      height={doc.height || 1080}
      defaultProps={{ doc }}
    />
  );
};
