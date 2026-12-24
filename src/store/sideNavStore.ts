import { create } from 'zustand';

type SideNavState = {
  open: boolean;
  /** Menu currently shown, so the drawer can highlight where you are. */
  activeMenuId: string | null;
  /**
   * Path the drawer was opened from when a menu item was tapped. When the user
   * comes back to this path (Back button / swipe back) the drawer reopens, so
   * it feels like the page was a layer on top of the menu.
   */
  returnPath: string | null;
  openSideNav: () => void;
  /** Close button, scrim tap, hardware back while open: plain close, no reopen. */
  closeSideNav: () => void;
  /** Close because a menu item is navigating away; reopen when coming back to `origin`. */
  closeForNavigation: (origin: string) => void;
  clearReturn: () => void;
  setActiveMenu: (id: string | null) => void;
};

/** Global open state so any header menu button can present the same drawer. */
export const useSideNavStore = create<SideNavState>()((set) => ({
  open: false,
  activeMenuId: null,
  returnPath: null,
  openSideNav: () => set({ open: true, returnPath: null }),
  closeSideNav: () => set({ open: false, returnPath: null }),
  closeForNavigation: (origin) => set({ open: false, returnPath: origin }),
  clearReturn: () => set({ returnPath: null }),
  setActiveMenu: (activeMenuId) => set({ activeMenuId }),
}));
