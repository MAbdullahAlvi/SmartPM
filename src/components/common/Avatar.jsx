import clsx from 'clsx'

export default function Avatar({ name = '', src, size = 'md', className = '' }) {
  const sizes = { xs: 'w-6 h-6 text-[10px]', sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-12 h-12 text-base', xl: 'w-16 h-16 text-xl' }
  const url = src || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=6366f1&color=fff&bold=true`
  return <img src={url} alt={name} title={name} className={clsx('rounded-full object-cover shrink-0', sizes[size], className)} />
}
