import { useMemo } from 'react';
import Ornament from './Ornament';
import treeImage from '../../tree.png';
import { ornamentOptions } from '../config/ornamentConfig';
import type { PublicWish } from '../types/campaign';

interface Props {
  wishes: PublicWish[];
  myWish?: { id: string; ornamentColor: string; ornamentPattern: string; moderationStatus: string } | null;
  onOrnamentClick?: (wish: PublicWish) => void;
  onEmptySlotClick?: () => void;
  newlyPlacedId?: string | null;
}

const ornamentPositions = [
  { left: 43, top: 20, size: 46 },
  { left: 57, top: 20, size: 46 },
  { left: 34, top: 29, size: 46 },
  { left: 50, top: 29, size: 46 },
  { left: 66, top: 29, size: 46 },
  { left: 29, top: 39, size: 46 },
  { left: 71, top: 39, size: 46 },
  { left: 25, top: 49, size: 46 },
  { left: 39, top: 49, size: 46 },
  { left: 61, top: 49, size: 46 },
  { left: 75, top: 49, size: 46 },
  { left: 28, top: 60, size: 46 },
  { left: 43, top: 60, size: 46 },
  { left: 57, top: 60, size: 46 },
  { left: 72, top: 60, size: 46 },
  { left: 50, top: 72, size: 46 },
];

export default function ChristmasTree({ myWish, onEmptySlotClick }: Props) {
  const decorativeOrnaments = useMemo(
    () => Array.from({ length: ornamentPositions.length }, () => (
      ornamentOptions[Math.floor(Math.random() * ornamentOptions.length)]
    )),
    [],
  );
  const isPending = myWish ? myWish.moderationStatus !== 'approved' : false;

  return (
    <div className="tree-container tree-container--asset">
      <img className="tree-image" src={treeImage} alt="Заснеженная новогодняя ёлка" />
      <div className="tree-ornaments-layer" aria-hidden="true">
        {decorativeOrnaments.map((option, index) => {
          const position = ornamentPositions[index];
          return (
            <div
              className="tree-decorative-ornament"
              key={`${option.id}-${index}`}
              style={{ left: `${position.left}%`, top: `${position.top}%` }}
            >
              <Ornament color={option.id} pattern="single" size={position.size} />
            </div>
          );
        })}
      </div>
      {myWish ? (
        <div className="tree-user-ornament" style={{ zIndex: 3 }}>
          <Ornament
            color={myWish.ornamentColor}
            pattern={myWish.ornamentPattern}
            size={46}
            isPending={isPending}
            isMine
            ariaLabel={isPending ? 'Ваш шар на проверке' : 'Ваш шар'}
          />
        </div>
      ) : (
        <button
          className="tree-user-slot"
          type="button"
          aria-label="Повесить свой шар на ёлку"
          onClick={onEmptySlotClick}
        >
          <span aria-hidden="true">+</span>
        </button>
      )}
    </div>
  );
}
