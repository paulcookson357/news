import { ImageResponse } from 'next/og';

export function generateImageMetadata() {
  return [
    {
      id: '192',
      size: { width: 192, height: 192 },
      contentType: 'image/png',
    },
    {
      id: '512',
      size: { width: 512, height: 512 },
      contentType: 'image/png',
    },
  ];
}

export default async function Icon({
  id,
}: {
  id: Promise<string>;
}) {
  const resolvedId = await id;
  const dim = resolvedId === '192' ? 192 : 512;
  const pad = Math.round(dim * 0.08);
  const letterSize = Math.round(dim * 0.56);
  const ruleHeight = Math.max(4, Math.round(dim * 0.032));

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: '#141413',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: `${pad}px`,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            border: `${Math.max(2, Math.round(dim * 0.015))}px solid #D4CCC0`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}
        >
          <span
            style={{
              color: '#F7F4EE',
              fontFamily: 'Georgia, "Times New Roman", serif',
              fontSize: `${letterSize}px`,
              fontWeight: 800,
              lineHeight: 1,
              marginBottom: `${Math.round(dim * 0.06)}px`,
            }}
          >
            M
          </span>
          <div
            style={{
              width: '54%',
              height: `${ruleHeight}px`,
              background: '#8B1E24',
            }}
          />
        </div>
      </div>
    ),
    {
      width: dim,
      height: dim,
    }
  );
}
