import { ImageResponse } from 'next/og';

export const size = {
  width: 180,
  height: 180,
};

export const contentType = 'image/png';

export default function AppleIcon() {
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
          padding: '14px',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            border: '3px solid #D4CCC0',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span
            style={{
              color: '#F7F4EE',
              fontFamily: 'Georgia, "Times New Roman", serif',
              fontSize: '102px',
              fontWeight: 800,
              lineHeight: 1,
              marginBottom: '10px',
            }}
          >
            M
          </span>
          <div
            style={{
              width: '54%',
              height: '6px',
              background: '#8B1E24',
            }}
          />
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
