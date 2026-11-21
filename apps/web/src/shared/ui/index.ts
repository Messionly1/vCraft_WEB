// Bộ thành phần giao diện dùng chung (FR-MEDIA-09, NFR-18). Hướng dẫn dùng: docs/05-ui-spec.md §3.
// Nhập từ đây: import { Button, Card, FormField, Input } from '../../shared/ui';
export { Button, ButtonLink, buttonClasses } from './Button';
export type { ButtonProps, ButtonLinkProps, ButtonSize, ButtonVariant } from './Button';
export { Card, CardBody, CardMedia } from './Card';
export { FormField, Input, Select, Textarea, controlClasses } from './FormField';
export { ErrorBanner, errorMessage } from './ErrorBanner';
export { Skeleton, SkeletonCard, SkeletonGrid, SkeletonText } from './Skeleton';
export { EmptyState } from './EmptyState';
export { StatusBadge } from './StatusBadge';
export { STATUS, statusInfo } from './status';
export type { StatusKind, StatusTone } from './status';
export { Pagination } from './Pagination';
export { pageRange, parsePageParam, totalPages } from './pageRange';
export { PageHeader } from './PageHeader';
export type { Crumb } from './PageHeader';
export { cn } from './cn';
