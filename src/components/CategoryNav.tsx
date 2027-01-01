import { horizontalListSortingStrategy, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useEffect, useRef } from 'react'

import { countOpen, findCategories } from '../domain/queries'
import type { Category, View } from '../domain/types'
import { useTranslate } from '../i18n/translate'
import { useData } from '../store/data-store'
import { openView, useUi } from '../store/ui-store'
import { GripIcon } from './icons'
import { NewCategoryForm } from './NewCategoryForm'
import { useIsPhone } from './use-media'

function NavButton({ view, name }: { view: View; name: string }) {
  const count = useData((state) => countOpen(state.tables, view))
  const isCurrent = useUi((state) => state.view === view)
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (isCurrent) button.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [isCurrent])
  return (
    <button ref={button} type="button" className="nav-button" aria-current={isCurrent} onClick={() => openView(view)}>
      <span>{name}</span>
      <small>{count}</small>
    </button>
  )
}

function CategoryItem({ category, sortable }: { category: Category; sortable: boolean }) {
  const translate = useTranslate()
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging, isOver, active } =
    useSortable({
      id: category.id,
      disabled: { draggable: !sortable, droppable: false },
      data: { type: 'category', name: category.name },
      attributes: { roleDescription: translate('reorder') },
    })
  const takesTask = isOver && active?.data.current?.type === 'task'
  return (
    <li
      ref={setNodeRef}
      className={[isDragging && 'row-dragged', takesTask && 'takes-task'].filter(Boolean).join(' ')}
      style={{ transform: CSS.Translate.toString(transform), transition }}>
      {sortable && (
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="grip"
          {...attributes}
          {...listeners}
          aria-label={`${translate('reorder')}: ${category.name}`}>
          <GripIcon />
        </button>
      )}
      <NavButton view={category.id} name={category.name} />
    </li>
  )
}

export function CategoryNav() {
  const translate = useTranslate()
  const isPhone = useIsPhone()
  const tables = useData((state) => state.tables)
  const categories = findCategories(tables)
  return (
    <nav className="nav" aria-label={translate('categories')}>
      <NavButton view="all" name={translate('all')} />
      <NavButton view="started" name={translate('started')} />
      <SortableContext
        items={categories.map((category) => category.id)}
        strategy={isPhone ? horizontalListSortingStrategy : verticalListSortingStrategy}>
        <ul>
          {categories.map((category) => (
            <CategoryItem key={category.id} category={category} sortable={!isPhone} />
          ))}
        </ul>
      </SortableContext>
      <NewCategoryForm onAdded={openView} />
    </nav>
  )
}
