-- Create function to insert a profile row when a new user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, full_name, avatar_url, role)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url',
    null -- role will be set by the frontend after signup
  );
  return new;
end;
$$ language plpgsql security definer;

-- Create trigger to call the function after a new user is created
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Enable RLS on profiles table
alter table public.profiles enable row level security;

-- Allow users to update their own profile
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Allow users to select their role after signup
create policy "Users can set their own role"
  on public.profiles for update
  using (auth.uid() = id);
