// Keeps the focused text box visible above the keyboard inside a ScrollView.
import { useCallback, useEffect, useState } from 'react';
import { Keyboard, Platform, TextInput } from 'react-native';

export function useKeyboardScroll(scrollRef, extraOffset = 110) {
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const scrollToFocused = useCallback(() => {
    const input = TextInput.State.currentlyFocusedInput?.();
    const scroll = scrollRef.current;
    if (!input || !scroll) return;
    const inner = scroll.getInnerViewRef?.() || scroll.getInnerViewNode?.();
    if (!inner || !input.measureLayout) return;
    try {
      input.measureLayout(
        inner,
        (_x, y) => scroll.scrollTo({ y: Math.max(0, y - extraOffset), animated: true }),
        () => {}
      );
    } catch {}
  }, [scrollRef, extraOffset]);

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const a = Keyboard.addListener(showEvt, () => {
      setKeyboardOpen(true);
      setTimeout(scrollToFocused, Platform.OS === 'ios' ? 60 : 160); // after the screen resizes
    });
    const b = Keyboard.addListener(hideEvt, () => setKeyboardOpen(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, [scrollToFocused]);

  // Call from an input's onFocus so moving between boxes also scrolls
  const onInputFocus = useCallback(() => {
    if (keyboardOpen) setTimeout(scrollToFocused, 60);
  }, [keyboardOpen, scrollToFocused]);

  return { keyboardOpen, onInputFocus };
}
