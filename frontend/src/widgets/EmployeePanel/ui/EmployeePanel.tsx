import { useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import { Add, Delete, Edit } from '@mui/icons-material';
import {
  useDeleteEmployeeMutation,
  useEmployeesQuery,
  type Employee,
} from '../../../entities/employee';
import { EmployeeForm } from '../../../features/employee-crud';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function EmployeePanel({ open, onClose }: Props) {
  const { data: employees = [] } = useEmployeesQuery();
  const deleteMut = useDeleteEmployeeMutation();
  const [editing, setEditing] = useState<Employee | null>(null);
  const [adding, setAdding] = useState(false);

  const closeForm = () => {
    setEditing(null);
    setAdding(false);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteMut.mutateAsync(id);
    } catch {
      alert('Ошибка удаления сотрудника');
    }
  };

  const showForm = adding || editing !== null;

  return (
    <Drawer anchor="right" open={open} onClose={onClose}>
      <Box sx={{ width: 360, p: 2 }}>
        <Typography variant="h6" gutterBottom>Сотрудники</Typography>
        <List>
          {employees.map((emp) => (
            <ListItem
              key={emp.id}
              secondaryAction={
                <Stack direction="row">
                  <IconButton size="small" onClick={() => { setEditing(emp); setAdding(false); }}>
                    <Edit fontSize="small" />
                  </IconButton>
                  <IconButton size="small" onClick={() => handleDelete(emp.id)}>
                    <Delete fontSize="small" />
                  </IconButton>
                </Stack>
              }
            >
              <ListItemAvatar>
                <Avatar sx={{ bgcolor: emp.color }}>{emp.name[0]}</Avatar>
              </ListItemAvatar>
              <ListItemText primary={emp.name} secondary={emp.position} />
            </ListItem>
          ))}
        </List>

        {showForm ? (
          <EmployeeForm key={editing?.id ?? 'new'} editing={editing} onDone={closeForm} />
        ) : (
          <Button startIcon={<Add />} onClick={() => setAdding(true)} sx={{ mt: 1 }}>
            Добавить сотрудника
          </Button>
        )}
      </Box>
    </Drawer>
  );
}
