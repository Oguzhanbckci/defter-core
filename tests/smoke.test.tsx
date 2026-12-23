import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';

describe('DefterCore Aşama 1 İskelet Doğrulaması', () => {
  it('ürün başlığını ve modüler katman tablosunu Türkçe olarak görüntüler', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'DefterCore' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Modüler Katman Yapısı Doğrulandı' }),
    ).toBeInTheDocument();
    expect(screen.getByText('src/plugin-api')).toBeInTheDocument();
    expect(screen.getByText('src/plugin-manager')).toBeInTheDocument();
  });
});
