import { useId, useState, type ReactNode } from 'react';
import { useForm as useHookForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from '@tanstack/react-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import './forms.css';

const required = z.string().trim().min(1, 'This field is required.');
const email = z.string().trim().pipe(z.email('Enter a valid email address.'));
const inquirySchema = z.object({
  fullName: required, email, role: required, projectType: required,
  message: z.string().trim().min(20, 'Use at least 20 characters.'), wantsFollowUp: z.boolean(),
});
const inquiryDefaults = {
  fullName: 'Alex Rivera', email: 'alex@example.com', role: '', projectType: 'Frontend refactor',
  message: '', wantsFollowUp: true,
};
const newProject = () => ({ projectName: '', projectStage: 'Discovery', budgetRange: 'Not specified', targetLaunch: '' });
const briefDefaults = {
  companyName: '', contactName: '', contactEmail: '', teamSize: '', projects: [newProject()],
  currentStack: '', requiredIntegrations: '', accessibilityRequired: false, accessibilityTarget: '',
  performanceReview: true, notes: '',
};
const briefSchema = z.object({
  companyName: required, contactName: required, contactEmail: email, teamSize: z.string(),
  projects: z.array(z.object({
    projectName: required, projectStage: z.string(), budgetRange: z.string(), targetLaunch: z.string(),
  })).min(1),
  currentStack: z.string(), requiredIntegrations: z.string(), accessibilityRequired: z.boolean(),
  accessibilityTarget: z.string(), performanceReview: z.boolean(), notes: z.string(),
}).refine(data => !data.accessibilityRequired || !!data.accessibilityTarget, {
  path: ['accessibilityTarget'], message: 'Choose an accessibility target.',
});

function Row({ label, error, children }: {
  label: string; error?: string;
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode;
}) {
  const { t } = useTranslation();
  const id = useId();
  return <div className="example-field">
    <label htmlFor={id}>{t(label)}</label>
    {children({ id, 'aria-invalid': !!error, 'aria-describedby': error ? id + '-error' : undefined })}
    {error && <span id={id + '-error'} role="alert">{t(error)}</span>}
  </div>;
}

function Actions({ reset, result }: { reset: () => void; result?: object }) {
  const { t } = useTranslation();
  return <>
    <div className="demo-actions">
      <button type="submit">{t('Validate and preview')}</button>
      <button type="button" onClick={reset}>{t('Reset')}</button>
    </div>
    {result && <div className="form-result">
      <strong role="status">{t('Valid data. Nothing was sent.')}</strong>
      <pre>{JSON.stringify(result, null, 2)}</pre>
    </div>}
  </>;
}

function Inquiry() {
  const { t } = useTranslation();
  const [result, setResult] = useState<z.infer<typeof inquirySchema>>();
  const { register, handleSubmit, reset, formState: { errors } } = useHookForm({
    defaultValues: inquiryDefaults, resolver: zodResolver(inquirySchema), mode: 'onBlur',
  });
  return <form noValidate autoComplete="off" onChange={() => setResult(undefined)}
    onSubmit={handleSubmit(values => setResult(values))}>
    <h3>{t('Project inquiry')}</h3>
    <div className="form-pair">
      <Row label="Full name" error={errors.fullName?.message}>{props => <input {...props} {...register('fullName')} />}</Row>
      <Row label="Email" error={errors.email?.message}>{props => <input type="email" {...props} {...register('email')} />}</Row>
      <Row label="Role" error={errors.role?.message}>{props => <input {...props} {...register('role')} />}</Row>
      <Row label="Project type">{props => <select {...props} {...register('projectType')}>
        {['Frontend refactor', 'React architecture', 'TypeScript review', 'UI implementation'].map(option =>
          <option key={option} value={option}>{t(option)}</option>)}
      </select>}</Row>
    </div>
    <Row label="Message" error={errors.message?.message}>{props => <textarea {...props} rows={3} {...register('message')} />}</Row>
    <label><input type="checkbox" {...register('wantsFollowUp')} /> {t('Request a follow-up')}</label>
    <Actions result={result} reset={() => { reset(); setResult(undefined); }} />
  </form>;
}

function Brief() {
  const { t } = useTranslation();
  const [result, setResult] = useState<typeof briefDefaults>();
  const form = useForm({
    defaultValues: briefDefaults,
    validators: { onSubmit: briefSchema },
    onSubmit: ({ value }) => setResult(briefSchema.parse(value)),
  });
  type TextField = Exclude<keyof typeof briefDefaults, 'projects' | 'accessibilityRequired' | 'performanceReview'>
    | `projects[${number}].${keyof ReturnType<typeof newProject>}`;
  function input(name: TextField, label: string, options?: string[], type = 'text') {
    return <form.Field name={name}>{field =>
      <Row label={label} error={field.state.meta.errors[0]?.message}>{props => options
        ? <select {...props} value={field.state.value} onChange={e => field.handleChange(e.target.value)}>
          {options.map(option => <option key={option} value={option}>{option ? t(option) : t('Select…')}</option>)}
        </select>
        : <input {...props} type={type} value={field.state.value} onChange={e => field.handleChange(e.target.value)} />}
      </Row>}
    </form.Field>;
  }
  return <form noValidate autoComplete="off" onChange={() => setResult(undefined)}
    onSubmit={event => { event.preventDefault(); void form.handleSubmit(); }}>
    <h3>{t('Dynamic project brief')}</h3>
    <div className="form-pair">
      {input('companyName', 'Company name')}
      {input('teamSize', 'Team size', ['', '1–5', '6–20', '21–50', '50+'])}
      {input('contactName', 'Contact name')}
      {input('contactEmail', 'Contact email', undefined, 'email')}
    </div>
    <form.Field name="projects" mode="array">{field => <>
      {field.state.value.map((_, index) => <fieldset key={index}>
        <legend>{t('Project {{number}}', { number: index + 1 })}</legend>
        <div className="form-pair">
          {input(`projects[${index}].projectName`, 'Project name')}
          {input(`projects[${index}].projectStage`, 'Stage', ['Discovery', 'Prototype', 'Active build', 'Refactor'])}
          {input(`projects[${index}].budgetRange`, 'Budget', ['Not specified', '$10k–$25k', '$25k–$50k', '$50k+'])}
          {input(`projects[${index}].targetLaunch`, 'Target launch', undefined, 'date')}
        </div>
        {field.state.value.length > 1 && <button type="button" onClick={() => {
          setResult(undefined); void field.removeValue(index);
        }}>{t('Remove project')}</button>}
      </fieldset>)}
      <button type="button" onClick={() => { setResult(undefined); field.pushValue(newProject()); }}>{t('+ Add project')}</button>
    </>}</form.Field>
    <div className="form-pair">
      {input('currentStack', 'Current stack')}
      {input('requiredIntegrations', 'Required integrations')}
    </div>
    <form.Field name="accessibilityRequired">{field =>
      <label><input type="checkbox" checked={field.state.value} onChange={e => {
        field.handleChange(e.target.checked);
        if (!e.target.checked) form.setFieldValue('accessibilityTarget', '');
      }} /> {t('Accessibility review')}</label>}
    </form.Field>
    <form.Subscribe selector={state => state.values.accessibilityRequired}>
      {required => required && input('accessibilityTarget', 'Accessibility target', ['', 'WCAG 2.2 AA', 'WCAG 2.2 AAA', 'Internal review'])}
    </form.Subscribe>
    <form.Field name="performanceReview">{field =>
      <label><input type="checkbox" checked={field.state.value} onChange={e => field.handleChange(e.target.checked)} /> {t('Performance review')}</label>}
    </form.Field>
    {input('notes', 'Additional notes')}
    <Actions result={result} reset={() => { form.reset(); setResult(undefined); }} />
  </form>;
}

export default function FormComparison() {
  const { t } = useTranslation();
  const [brief, setBrief] = useState(false);
  return <section className="form-comparison" aria-label={t('Form comparison')}>
    <div className="form-switch">
      <button aria-pressed={!brief} onClick={() => setBrief(false)}>React Hook Form</button>
      <button aria-pressed={brief} onClick={() => setBrief(true)}>TanStack Form</button>
    </div>
    <p>{t('Practice only. Use sample data. Nothing leaves this page.')}</p>
    <div hidden={brief}><Inquiry /></div>
    <div hidden={!brief}><Brief /></div>
  </section>;
}
