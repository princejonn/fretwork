// @fretwork/ui — the Fretwork design system on MUI. Theme + fonts, the responsive AppShell, and
// art-forward browse cards. Shared by web + desktop; router-agnostic (nav is injected).
export { AppTheme } from "./theme/AppTheme";
export { theme, logoFontFamily, authorFontFamily } from "./theme/theme";
export { AdvancedFilters, type AdvancedFiltersProps } from "./components/AdvancedFilters";
export {
  InstrumentPreferences,
  type InstrumentPreferencesProps,
  type InstrumentChoice,
  type DifficultyChoice,
} from "./components/InstrumentPreferences";
export {
  LibraryFolders,
  type LibraryFoldersProps,
  type LibraryFolderItem,
} from "./components/LibraryFolders";
export {
  LibraryFilterBar,
  type LibraryFilterBarProps,
  type LibraryFilter,
} from "./components/LibraryFilterBar";
export {
  DownloadPreferences,
  type DownloadPreferencesProps,
  type DownloadPreferencesValue,
} from "./components/DownloadPreferences";
export {
  AppShell,
  type AppShellProps,
  type NavItem,
  type NavEntry,
} from "./components/AppShell";
export { Breadcrumbs, type BreadcrumbsProps, type Crumb } from "./components/Breadcrumbs";
export { BrowseRow, type BrowseRowProps } from "./components/BrowseRow";
export {
  ChartTable,
  type ChartTableProps,
  type ChartTableRow,
  type ChartTableInstrument,
  type ChartTableAuthor,
  type ChartTableIssue,
} from "./components/ChartTable";
export {
  ActionButton,
  type ActionButtonProps,
  type ActionColor,
} from "./components/ActionButton";
export { DownloadButton, type DownloadButtonProps } from "./components/DownloadButton";
export {
  BulkDownloadButton,
  type BulkDownloadButtonProps,
} from "./components/BulkDownloadButton";
export { SubscribeButton, type SubscribeButtonProps } from "./components/SubscribeButton";
export { ViewButton, type ViewButtonProps } from "./components/ViewButton";
export { RemindButton, type RemindButtonProps } from "./components/RemindButton";
export { SongActions, type SongActionsProps } from "./components/SongActions";
export { CollageCard, type CollageCardProps } from "./components/CollageCard";
export { CoverCard, type CoverCardProps } from "./components/CoverCard";
export { CoverCollage, type CoverCollageProps } from "./components/CoverCollage";
export { DifficultyBadge, type DifficultyBadgeProps } from "./components/DifficultyBadge";
export { IntensityMeter, type IntensityMeterProps } from "./components/IntensityMeter";
export {
  InstrumentDetailTable,
  type InstrumentDetail,
  type InstrumentDetailTableProps,
} from "./components/InstrumentDetailTable";
export { DetailHeader, type DetailHeaderProps } from "./components/DetailHeader";
export { EmbedPlayer, type EmbedPlayerProps } from "./components/EmbedPlayer";
export {
  InstrumentIcon,
  type InstrumentIconProps,
  type HighlightKind,
} from "./components/InstrumentIcon";
export {
  ListenSection,
  type ListenSectionProps,
  type ListenLink,
} from "./components/ListenSection";
export {
  PlayButton,
  type PlayButtonProps,
  type PlayButtonState,
} from "./components/PlayButton";
export { PreviewButton, type PreviewButtonProps } from "./components/PreviewButton";
export { ProviderButton, type ProviderButtonProps } from "./components/ProviderButton";
export { ProviderIcon, type ProviderIconProps } from "./components/ProviderIcon";
export { PROVIDER_META, providerMeta, type ProviderMeta } from "./components/providers";
export {
  FilterSelect,
  type FilterSelectProps,
  type FilterOption,
} from "./components/FilterSelect";
export {
  LanguageSwitcher,
  type LanguageSwitcherProps,
  type LanguageOption,
} from "./components/LanguageSwitcher";
export { LetterBar, type LetterBarProps } from "./components/LetterBar";
export {
  ThemeModeSwitcher,
  type ThemeModeSwitcherProps,
  type ThemeMode,
} from "./components/ThemeModeSwitcher";
export { MediaCard, type MediaCardProps } from "./components/MediaCard";
export {
  SongCard,
  type SongCardProps,
  type SongCardInstrument,
  type SongCardAuthor,
} from "./components/SongCard";
export {
  SongGrid,
  SONG_CARD_MIN_WIDTH,
  GRID_PAGE_MAX_WIDTH,
  type SongGridProps,
} from "./components/SongGrid";
export { MiniPlayer, type MiniPlayerProps } from "./components/MiniPlayer";
export {
  PlayerProvider,
  usePlayer,
  type PlayerTrack,
  type PlayerContextValue,
} from "./player/PlayerProvider";
export { MediaExclusivityProvider, useMediaExclusivity } from "./player/MediaExclusivity";
export {
  ChartPlayerProvider,
  useChartPlayer,
  type ChartPlayerTrack,
  type ChartPlayerContextValue,
  type ChartPlayerMode,
  type ChartPreviewTarget,
} from "./player/ChartPlayerProvider";
export { ChartPlayer, type ChartPlayerProps } from "./components/ChartPlayer";
export {
  ChartPreviewPlayer,
  type ChartPreviewPlayerProps,
  type ChartPreviewStatus,
} from "./components/ChartPreviewPlayer";
export { PaginationBar, type PaginationBarProps } from "./components/PaginationBar";
export {
  LibraryTable,
  type LibraryTableProps,
  type LibraryTableRow,
  type LibraryTableInstrument,
} from "./components/LibraryTable";
export {
  DownloadStatusBar,
  type DownloadStatusBarProps,
} from "./components/DownloadStatusBar";
export {
  DownloadsTable,
  type DownloadsTableProps,
  type DownloadTableRow,
  type DownloadRowStatus,
} from "./components/DownloadsTable";
export { SectionPager, type SectionPagerProps } from "./components/SectionPager";
export { RangeField, type RangeFieldProps } from "./components/RangeField";
export { TextFilterField, type TextFilterFieldProps } from "./components/TextFilterField";
export { SearchField, type SearchFieldProps } from "./components/SearchField";
export { SearchLayout, type SearchLayoutProps } from "./components/SearchLayout";
export {
  SuggestField,
  type SuggestFieldProps,
  type SuggestOption,
} from "./components/SuggestField";
export {
  SortableList,
  type SortableListProps,
  type SortableListItem,
} from "./components/SortableList";
export {
  SortButtons,
  type SortButtonsProps,
  type SortOption,
  type SortValue,
} from "./components/SortButtons";
