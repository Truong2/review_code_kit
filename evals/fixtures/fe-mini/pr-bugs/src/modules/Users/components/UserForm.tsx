import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useCreateUser } from '../hooks/useUsers';

const schema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(100),
});

type FormValues = z.infer<typeof schema>;

export function UserForm({ onDone }: { onDone: () => void }) {
  const { register, handleSubmit, formState } = useForm<FormValues>({ resolver: zodResolver(schema) });
  const createUser = useCreateUser();

  const onSubmit = (values: FormValues) => {
    createUser.mutate(values, { onSuccess: onDone });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <label>
        Email
        <input {...register('email')} />
      </label>
      {formState.errors.email && <span>{formState.errors.email.message}</span>}
      <label>
        Tên
        <input {...register('name')} />
      </label>
      <button type="submit">Lưu</button>
    </form>
  );
}
