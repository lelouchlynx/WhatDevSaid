import React, { useState, useEffect } from 'react';

const CHARACTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$*';

export default function DecryptionText({ rawText, translatedText }) {
  const safeTranslated = translatedText || '';
  const [displayText, setDisplayText] = useState(rawText || 'Processing technical data...');
  const [phase, setPhase] = useState('raw'); // 'raw', 'scrambling', 'resolved'

  useEffect(() => {
    let interval;
    const initialDelay = setTimeout(() => {
      if (!safeTranslated) {
        setDisplayText('');
        setPhase('resolved');
        return;
      }

      setPhase('scrambling');
      let iteration = 0;
      const targetLength = safeTranslated.length;

      interval = setInterval(() => {
        setDisplayText(
          safeTranslated
            .split('')
            .map((_, index) => {
              if (index < iteration) return safeTranslated[index];
              if (index < iteration + Math.max(3, targetLength / 5)) {
                return CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
              }
              return '';
            })
            .join('')
        );

        iteration += targetLength / 40;

        if (iteration >= targetLength) {
          clearInterval(interval);
          setDisplayText(safeTranslated);
          setPhase('resolved');
        }
      }, 40);
    }, 1500);

    return () => {
      clearTimeout(initialDelay);
      if (interval) clearInterval(interval);
    };
  }, [rawText, safeTranslated]);

  if (phase === 'raw') {
    return (
      <div className="decryption-raw" style={{ 
        fontFamily: 'var(--font-mono)', 
        color: 'var(--color-info)',
        fontSize: '0.9em',
        padding: 'var(--space-sm) var(--space-md)',
        background: 'oklch(0% 0 0 / 0.05)',
        borderRadius: 'var(--radius-sm)',
        borderLeft: '2px solid var(--color-info)',
        animation: 'pulse 1.5s infinite'
      }}>
        <span style={{ fontSize: '0.8em', opacity: 0.6, display: 'block', marginBottom: '4px' }}>RAW INPUT:</span>
        <code>{displayText}</code>
      </div>
    );
  }

  return (
    <p className={`decryption-text ${phase === 'resolved' ? 'resolved' : 'scrambling'}`} style={{
      fontFamily: phase === 'scrambling' ? 'var(--font-mono)' : 'inherit',
      transition: 'color 0.3s ease',
      color: phase === 'resolved' ? 'inherit' : 'var(--client-text-muted)'
    }}>
      {displayText}
    </p>
  );
}
