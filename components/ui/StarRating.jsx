'use client';

import { useState } from 'react';
import { C } from '@/lib/constants';

export function StarRating({ value, onChange, color = C.purple }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1.5">
      {[1, 2, 3, 4, 5].map(n => (
        <span
          key={n}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(n)}
          className="text-[22px] cursor-pointer transition-colors duration-150"
          style={{ color: n <= (hover || value) ? color : C.grayDim }}
        >
          ★
        </span>
      ))}
    </div>
  );
}
