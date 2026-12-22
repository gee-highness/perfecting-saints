import { describe, expect, it } from 'vitest';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  it('starts empty', () => {
    expect(new ToastService().toasts()).toEqual([]);
  });

  it('show() appends a toast with the given tone', () => {
    const s = new ToastService();
    s.show('hello', 'ok');
    expect(s.toasts().length).toBe(1);
    expect(s.toasts()[0].text).toBe('hello');
    expect(s.toasts()[0].tone).toBe('ok');
  });

  it('ok/bad/info set the matching tone', () => {
    const s = new ToastService();
    s.ok('a'); s.bad('b'); s.info('c');
    expect(s.toasts().map((t) => t.tone)).toEqual(['ok', 'bad', 'info']);
  });

  it('assigns unique ids', () => {
    const s = new ToastService();
    s.info('a'); s.info('b');
    const ids = s.toasts().map((t) => t.id);
    expect(new Set(ids).size).toBe(2);
  });

  it('dismiss() removes only that toast', () => {
    const s = new ToastService();
    s.info('a'); s.info('b');
    const first = s.toasts()[0].id;
    s.dismiss(first);
    expect(s.toasts().length).toBe(1);
    expect(s.toasts()[0].text).toBe('b');
  });

  it('dismiss() with an unknown id is a no-op', () => {
    const s = new ToastService();
    s.info('a');
    s.dismiss(99999);
    expect(s.toasts().length).toBe(1);
  });
});
