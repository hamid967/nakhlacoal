import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Gallery } from '../Gallery';
import { productImages } from '@/data/alNakhlaProduct';

const setup = (isAr = true) => render(<Gallery images={productImages} isAr={isAr} />);

describe('Gallery', () => {
  it('shows 01 / 06 and changes the image when a thumbnail is pressed', async () => {
    setup();
    expect(screen.getByText('01 / 06')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /03 — تجربة البخور/ }));
    expect(screen.getByText('03 / 06')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /03 — تجربة البخور/ })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByText('تجربة البخور', { selector: 'p' })).toBeInTheDocument();
  });

  it('next/prev buttons wrap around', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'الصورة السابقة' }));
    expect(screen.getByText('06 / 06')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'الصورة التالية' }));
    expect(screen.getByText('01 / 06')).toBeInTheDocument();
  });

  it('lazy-loads: only visited slides are rendered', async () => {
    const { container } = setup();
    expect(container.querySelectorAll('.nk-slide')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: /02 —/ }));
    expect(container.querySelectorAll('.nk-slide')).toHaveLength(2);
  });

  it('opens the lightbox, navigates by keyboard (RTL: ArrowLeft = next) and closes on Escape', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'تكبير الصورة' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByText('01 / 06')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(within(screen.getByRole('dialog')).getByText('02 / 06')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(within(screen.getByRole('dialog')).getByText('01 / 06')).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).not.toBe('hidden');
  });

  it('lightbox zoom toggles from the toolbar and uses LTR arrows in English', async () => {
    setup(false);
    await userEvent.click(screen.getByRole('button', { name: 'Enlarge image' }));
    await userEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(within(screen.getByRole('dialog')).getByText('02 / 06')).toBeInTheDocument();
  });
});
