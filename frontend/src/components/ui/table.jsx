import * as React from 'react'
import { cn } from '../../lib/utils'

const Table = ({ className, ...props }) => (
  <div className="relative w-full overflow-x-auto">
    <table className={cn('w-full caption-bottom text-sm', className)} {...props} />
  </div>
)
const TableHeader = ({ className, ...props }) => <thead className={cn('[&_tr]:border-b [&_tr]:border-line', className)} {...props} />
const TableBody = ({ className, ...props }) => <tbody className={cn('[&_tr:last-child]:border-0', className)} {...props} />
const TableRow = ({ className, ...props }) => (
  <tr className={cn('border-b border-line transition-colors hover:bg-subtle/60 data-[state=selected]:bg-subtle', className)} {...props} />
)
const TableHead = ({ className, ...props }) => (
  <th className={cn('h-10 px-4 text-left align-middle text-xs font-medium text-ink-3 whitespace-nowrap', className)} {...props} />
)
const TableCell = ({ className, ...props }) => <td className={cn('px-4 py-3 align-middle', className)} {...props} />

export { Table, TableHeader, TableBody, TableHead, TableRow, TableCell }
