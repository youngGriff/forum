type ValidationIssue = {
  instancePath?: string;
  keyword?: string;
  message?: string;
  params?: {
    missingProperty?: string;
    additionalProperty?: string;
  };
};

type ValidationTree = {
  [key: string]: ValidationTree | string[];
};

const ROOT_KEY = '_root';

const normalizeMessage = (issue: ValidationIssue): string => {
  if (issue.keyword === 'required') {
    return 'Required';
  }
  if (issue.message && issue.message.length > 0) {
    return issue.message[0].toUpperCase() + issue.message.slice(1);
  }
  return 'Invalid value';
};

const getPathSegments = (issue: ValidationIssue): string[] => {
  const segments = (issue.instancePath ?? '')
    .split('/')
    .filter(Boolean)
    .map((value) => decodeURIComponent(value));

  if (issue.keyword === 'required' && issue.params?.missingProperty) {
    segments.push(issue.params.missingProperty);
  }
  if (issue.keyword === 'additionalProperties' && issue.params?.additionalProperty) {
    segments.push(issue.params.additionalProperty);
  }

  return segments;
};

const addToTree = (tree: ValidationTree, path: string[], message: string): void => {
  const targetPath = path.length === 0 ? [ROOT_KEY] : path;
  let cursor: ValidationTree = tree;

  for (let i = 0; i < targetPath.length; i += 1) {
    const key = targetPath[i];
    const isLeaf = i === targetPath.length - 1;
    const current = cursor[key];

    if (isLeaf) {
      if (Array.isArray(current)) {
        current.push(message);
      } else {
        cursor[key] = [message];
      }
      return;
    }

    if (!current || Array.isArray(current)) {
      cursor[key] = {};
    }
    cursor = cursor[key] as ValidationTree;
  }
};

export const formatValidationErrors = (validation: unknown): ValidationTree => {
  if (!Array.isArray(validation)) {
    return {};
  }

  const tree: ValidationTree = {};
  for (const rawIssue of validation) {
    const issue = rawIssue as ValidationIssue;
    const message = normalizeMessage(issue);
    const path = getPathSegments(issue);
    addToTree(tree, path, message);
  }

  return tree;
};
