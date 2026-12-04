import { isNonEmpty, type ValidationIssue, type WorkspaceValidator } from './types'

const CATEGORIES = ['precio', 'fuera_catalogo', 'queja_insulto', 'tecnica', 'casual']

export const validateEntrenamiento: WorkspaceValidator = (workspace) => {
  const issues: ValidationIssue[] = []
  workspace.goldenExamples.forEach((example, index) => {
    if (!isNonEmpty(example.userQuestion)) {
      issues.push({ field: `goldenExamples[${index}].userQuestion`, message: 'La pregunta del ejemplo de oro es obligatoria.' })
    }
    if (!isNonEmpty(example.idealAnswer)) {
      issues.push({ field: `goldenExamples[${index}].idealAnswer`, message: 'La respuesta ideal es obligatoria.' })
    }
    if (!CATEGORIES.includes(example.category)) {
      issues.push({ field: `goldenExamples[${index}].category`, message: 'La categoria del ejemplo no es valida.' })
    }
  })
  return issues
}
