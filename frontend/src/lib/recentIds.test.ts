import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  RECENT_CHANGE_EVENT,
  forgetId,
  isStorageAvailable,
  readRecentIds,
  rememberId,
} from './recentIds';

const USER = 7;

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  localStorage.clear();
});

describe('rememberId', () => {
  it('puts the newest id first and moves a repeated id to the front', () => {
    rememberId(USER, 'tests', 1);
    rememberId(USER, 'tests', 2);
    rememberId(USER, 'tests', 3);
    expect(readRecentIds(USER, 'tests')).toEqual([3, 2, 1]);

    rememberId(USER, 'tests', 1);
    expect(readRecentIds(USER, 'tests')).toEqual([1, 3, 2]);
  });

  it('keeps at most 50 ids, dropping the oldest', () => {
    for (let id = 1; id <= 55; id++) rememberId(USER, 'groups', id);
    const ids = readRecentIds(USER, 'groups');
    expect(ids).toHaveLength(50);
    expect(ids[0]).toBe(55);
    expect(ids[49]).toBe(6);
  });

  it('notifies the current tab on change, but not when the id is already first', () => {
    const listener = vi.fn();
    window.addEventListener(RECENT_CHANGE_EVENT, listener);
    try {
      rememberId(USER, 'tests', 1);
      expect(listener).toHaveBeenCalledTimes(1);
      rememberId(USER, 'tests', 1);
      expect(listener).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener(RECENT_CHANGE_EVENT, listener);
    }
  });
});

describe('forgetId', () => {
  it('removes the id and keeps the rest in order', () => {
    [1, 2, 3].forEach((id) => rememberId(USER, 'assignments', id));
    forgetId(USER, 'assignments', 2);
    expect(readRecentIds(USER, 'assignments')).toEqual([3, 1]);
  });

  it('does nothing for an unknown id', () => {
    rememberId(USER, 'assignments', 1);
    const listener = vi.fn();
    window.addEventListener(RECENT_CHANGE_EVENT, listener);
    try {
      forgetId(USER, 'assignments', 99);
      expect(listener).not.toHaveBeenCalled();
      expect(readRecentIds(USER, 'assignments')).toEqual([1]);
    } finally {
      window.removeEventListener(RECENT_CHANGE_EVENT, listener);
    }
  });
});

describe('per-user and per-kind keys', () => {
  it('keeps lists of different users and kinds apart', () => {
    rememberId(1, 'tests', 10);
    rememberId(2, 'tests', 20);
    rememberId(1, 'groups', 30);

    expect(readRecentIds(1, 'tests')).toEqual([10]);
    expect(readRecentIds(2, 'tests')).toEqual([20]);
    expect(readRecentIds(1, 'groups')).toEqual([30]);
    expect(readRecentIds(2, 'groups')).toEqual([]);
    expect(localStorage.getItem('teacher:1:tests')).toBe('[10]');
  });
});

describe('corrupted storage', () => {
  it('returns [] for invalid JSON', () => {
    localStorage.setItem(`teacher:${USER}:tests`, '{not json');
    expect(readRecentIds(USER, 'tests')).toEqual([]);
  });

  it('returns [] for a non-array value', () => {
    localStorage.setItem(`teacher:${USER}:tests`, '{"a":1}');
    expect(readRecentIds(USER, 'tests')).toEqual([]);
  });

  it('filters out anything that is not a positive integer', () => {
    localStorage.setItem(
      `teacher:${USER}:tests`,
      JSON.stringify([5, '6', 0, -1, 1.5, null, { id: 2 }, 7]),
    );
    expect(readRecentIds(USER, 'tests')).toEqual([5, 7]);
  });

  it('recovers when remembering on top of a corrupted value', () => {
    localStorage.setItem(`teacher:${USER}:tests`, 'garbage');
    rememberId(USER, 'tests', 4);
    expect(readRecentIds(USER, 'tests')).toEqual([4]);
  });
});

describe('unavailable storage', () => {
  it('reports unavailability and swallows write errors', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });
    expect(isStorageAvailable()).toBe(false);
    expect(() => rememberId(USER, 'tests', 1)).not.toThrow();
    expect(readRecentIds(USER, 'tests')).toEqual([]);
  });

  it('reports availability normally', () => {
    expect(isStorageAvailable()).toBe(true);
  });
});
