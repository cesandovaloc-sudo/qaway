import { isNonEmpty, type ValidationIssue, type WorkspaceValidator } from './types'

export const validateCatalogo: WorkspaceValidator = (workspace) => {
  const issues: ValidationIssue[] = []
  workspace.knowledgeBase.forEach((item, index) => {
    if (!isNonEmpty(item.title)) {
      issues.push({ field: `knowledgeBase[${index}].title`, message: 'El titulo del conocimiento es obligatorio.' })
    }
    if (!isNonEmpty(item.description)) {
      issues.push({ field: `knowledgeBase[${index}].description`, message: 'La descripcion del conocimiento es obligatoria.' })
    }
    if (!isNonEmpty(item.category)) {
      issues.push({ field: `knowledgeBase[${index}].category`, message: 'La categoria del conocimiento es obligatoria.' })
    }
  })
  workspace.faqs.forEach((faq, index) => {
    if (!isNonEmpty(faq.question)) {
      issues.push({ field: `faqs[${index}].question`, message: 'La pregunta frecuente es obligatoria.' })
    }
    if (!isNonEmpty(faq.answer)) {
      issues.push({ field: `faqs[${index}].answer`, message: 'La respuesta frecuente es obligatoria.' })
    }
  })
  return issues
}
