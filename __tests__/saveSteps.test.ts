import { detectBrowser } from '../src/app/open-audio/saveSteps';
import { getOpenAudioUrl } from '../src/lib/openAudio';

const UA = {
  safariMac:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  chromeMac:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  edge:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  firefox:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0',
  iphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  iphoneChrome:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
  android:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
};

describe('detectBrowser', () => {
  test.each([
    ['safariMac', 0, 'safari-mac'],
    ['safariMac', 5, 'ios'], // iPad asks for the desktop site
    ['chromeMac', 0, 'chromium'],
    ['edge', 0, 'chromium'],
    ['firefox', 0, 'firefox'],
    ['iphone', 5, 'ios'],
    ['iphoneChrome', 5, 'ios-other'],
    ['android', 5, 'android'],
  ] as const)('%s (touch points %d) → %s', (name, touch, expected) => {
    expect(detectBrowser(UA[name], touch)).toBe(expected);
  });
});

test('the save page link carries the title', () => {
  expect(getOpenAudioUrl('https://x.test/a b.mp3', 'Ep 1 & 2')).toBe(
    '/open-audio?url=https%3A%2F%2Fx.test%2Fa+b.mp3&title=Ep+1+%26+2',
  );
});
