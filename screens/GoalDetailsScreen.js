import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Modal,
  Alert,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { supabase } from '../supabase';
import { DatePickerModal, TimePickerModal } from 'react-native-paper-dates';
import { enUS } from 'date-fns/locale';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons'; 
import { isToday } from 'date-fns';

// Custom button component - Refined for a cleaner look
const CustomButton = ({ title, onPress, style, textStyle, iconName }) => (
  <TouchableOpacity style={[styles.customButton, style]} onPress={onPress}>
    {iconName && (
      <Icon name={iconName} size={18} color={textStyle?.color || styles.customButtonText.color} style={styles.buttonIcon} />
    )}
    <Text style={[styles.customButtonText, textStyle]}>{title}</Text>
  </TouchableOpacity>
);

const formatDateString = date => {
  if (!date) return '';
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const formatTime = date => {
  if (!date) return '';
  const d = new Date(date);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export default function GoalDetailsScreen({ route, navigation }) {
  const { goal } = route.params;
  const [microGoals, setMicroGoals] = useState([]);

  // Add micro goal state
  const [newMicroGoal, setNewMicroGoal] = useState('');
  const [targetDate, setTargetDate] = useState(new Date());
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [timePickerVisible, setTimePickerVisible] = useState(false);

  // Edit micro goal state
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingMicroGoal, setEditingMicroGoal] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDate, setEditDate] = useState(new Date());
  const [editDatePickerVisible, setEditDatePickerVisible] = useState(false);
  const [editTimePickerVisible, setEditTimePickerVisible] = useState(false);

  // Today's Tasks modal state + list
  const [todayTasksModalVisible, setTodayTasksModalVisible] = useState(false);
  const [todayTasks, setTodayTasks] = useState([]);

  useEffect(() => {
    fetchMicroGoals();
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', fetchMicroGoals);
    return unsubscribe;
  }, [navigation]);

  const fetchMicroGoals = async () => {
    const { data, error } = await supabase
      .from('micro_goals')
      .select('*')
      .eq('goal_id', goal.id)
      .order('created_at', { ascending: false });
    if (error) {
      Alert.alert('Error', error.message);
      return;
    }
    setMicroGoals(data || []);
  };

  const addMicroGoal = async () => {
    if (!newMicroGoal.trim()) {
      Alert.alert('Missing Title', 'Please add a title for the micro goal');
      return;
    }
    const isoDate = targetDate.toISOString();
    const { data, error } = await supabase
      .from('micro_goals')
      .insert([{ title: newMicroGoal.trim(), goal_id: goal.id, target_date: isoDate, completed: false }])
      .select();
    if (error) {
      Alert.alert('Error', error.message);
      return;
    }
    setMicroGoals([data[0], ...microGoals]);
    setNewMicroGoal('');
    setTargetDate(new Date());
  };

  const openEditModal = (microGoal) => {
    setEditingMicroGoal(microGoal);
    setEditTitle(microGoal.title);
    setEditDate(new Date(microGoal.target_date));
    setEditModalVisible(true);
  };

  const saveEdit = async () => {
    if (!editTitle.trim()) {
      Alert.alert('Missing Title', 'Please add a title for the micro goal');
      return;
    }
    const isoDate = editDate.toISOString();
    const { error } = await supabase
      .from('micro_goals')
      .update({ title: editTitle.trim(), target_date: isoDate })
      .eq('id', editingMicroGoal.id);
    if (error) {
      Alert.alert('Error', error.message);
      return;
    }
    setEditModalVisible(false);
    fetchMicroGoals();
  };

  const toggleMicroGoal = async (item, fromTodayTasks = false) => {
    const { error } = await supabase
      .from('micro_goals')
      .update({ completed: !item.completed })
      .eq('id', item.id);
    if (error) {
      Alert.alert('Error', error.message);
      return;
    }
    if(fromTodayTasks){
      // update todayTasks list
      setTodayTasks(old => old.map(mg => mg.id === item.id ? {...mg, completed: !mg.completed} : mg));
    }
    fetchMicroGoals();
  };

  const deleteMicroGoal = async (item) => {
    Alert.alert('Delete micro goal?', 'This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await supabase.from('micro_goals').delete().eq('id', item.id);
          fetchMicroGoals();
          setTodayTasks(old => old.filter(mg => mg.id !== item.id));
        },
      },
    ]);
  };

  const fetchTodayTasks = () => {
    const filtered = microGoals.filter(
      mg => mg.target_date && isToday(new Date(mg.target_date)) && !mg.completed
    );
    setTodayTasks(filtered);
    setTodayTasksModalVisible(true);
  };

  // Micro Goal Renderer
  const renderMicroGoal = ({ item }) => (
    <View style={styles.microGoalRow}>
      {/* Checkbox */}
      <TouchableOpacity onPress={() => toggleMicroGoal(item)} style={styles.checkButton}>
        <Icon 
          name={item.completed ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'} 
          size={24} 
          color={item.completed ? styles.colors.success : styles.colors.secondary} 
        />
      </TouchableOpacity>
      
      {/* Title and Date */}
      <View style={styles.microGoalContent}>
        <Text style={[styles.microGoalTitle, item.completed && styles.completedText]}>
          {item.title}
        </Text>
        <Text style={styles.microGoalDate}>
          Due: {formatDateString(item.target_date)} at {formatTime(item.target_date)}
        </Text>
      </View>

      {/* Action Buttons */}
      <TouchableOpacity onPress={() => openEditModal(item)} style={styles.actionIcon}>
        <Icon name="pencil-outline" size={20} color={styles.colors.warning} />
      </TouchableOpacity>
      <TouchableOpacity onPress={() => deleteMicroGoal(item)} style={styles.actionIcon}>
        <Icon name="trash-can-outline" size={20} color={styles.colors.danger} />
      </TouchableOpacity>
    </View>
  );

  // Today Task Renderer (simplified date)
  const renderTodayTask = ({ item }) => (
    <View style={styles.microGoalRow}>
      <TouchableOpacity onPress={() => toggleMicroGoal(item, true)} style={styles.checkButton}>
        <Icon 
          name={item.completed ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'} 
          size={24} 
          color={item.completed ? styles.colors.success : styles.colors.secondary} 
        />
      </TouchableOpacity>
      <View style={styles.microGoalContent}>
        <Text style={[styles.microGoalTitle, item.completed && styles.completedText]}>
          {item.title}
        </Text>
        <Text style={styles.microGoalDate}>
          Time: {formatTime(item.target_date)}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      
      {/* Scrollable Content Area */}
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Goal Overview Card */}
        <View style={styles.card}>
          <Text style={styles.goalTitle} numberOfLines={2}>{goal.title}</Text>
          <Text style={styles.goalDescription}>{goal.description || 'No description provided.'}</Text>
          <View style={styles.dateContainer}>
            <Icon name="calendar-check" size={16} color={styles.colors.primary} />
            <Text style={styles.goalDateText}>Target: {formatDateString(goal.target_date)} at {formatTime(goal.target_date)}</Text>
          </View>
        </View>

        {/* List of Micro Goals */}
        <Text style={styles.listHeader}>Micro Goals ({microGoals.length})</Text>
        {microGoals.length > 0 ? (
          <FlatList
            data={microGoals}
            renderItem={renderMicroGoal}
            keyExtractor={item => item.id.toString()}
            scrollEnabled={false} // Disable inner scrolling to allow parent ScrollView to work
          />
        ) : (
          <Text style={styles.emptyListText}>Start breaking down your goal!</Text>
        )}

        {/* --- ADD MICRO GOAL SECTION (MOVED UP) --- */}
        <View style={styles.addGoalArea}>
          <Text style={styles.addGoalHeader}>Add New Task</Text>
          <TextInput
            style={styles.input}
            placeholder="New Micro Goal Title"
            placeholderTextColor={styles.colors.placeholder}
            value={newMicroGoal}
            onChangeText={setNewMicroGoal}
          />

          <View style={styles.dateTimeRow}>
            {/* Date Selector */}
            <TouchableOpacity style={[styles.dateButton, styles.dateTimeButton]} onPress={() => setDatePickerVisible(true)}>
              <Icon name="calendar" size={16} color={styles.colors.primary} />
              <Text style={styles.dateTimeButtonText}>Date: {formatDateString(targetDate)}</Text>
            </TouchableOpacity>

            {/* Time Selector */}
            <TouchableOpacity style={[styles.dateButton, styles.dateTimeButton]} onPress={() => setTimePickerVisible(true)}>
              <Icon name="clock-outline" size={16} color={styles.colors.primary} />
              <Text style={styles.dateTimeButtonText}>Time: {formatTime(targetDate)}</Text>
            </TouchableOpacity>
          </View>
          
          {/* Action Buttons Row */}
          <View style={styles.buttonRow}>
            <CustomButton 
              title="Today's Tasks" 
              onPress={fetchTodayTasks} 
              style={[styles.smallActionButton, { backgroundColor: styles.colors.info }]} 
              textStyle={styles.smallActionButtonText}
              iconName="calendar-clock"
            />
            <CustomButton 
              title="Add Task" 
              onPress={addMicroGoal} 
              style={[styles.smallActionButton, styles.addButton]} 
              textStyle={styles.smallActionButtonText}
              iconName="plus-circle"
            />
          </View>
        </View>
        {/* --- END ADD MICRO GOAL SECTION --- */}

      </ScrollView>

      {/* Date Picker Modal (remains outside ScrollView for full screen visibility) */}
      <DatePickerModal
        locale={enUS}
        visible={datePickerVisible}
        date={targetDate}
        onConfirm={({ date }) => {
          const newDate = new Date(targetDate);
          newDate.setFullYear(date.getFullYear(), date.getMonth(), date.getDate());
          setTargetDate(newDate);
          setDatePickerVisible(false);
        }}
        onDismiss={() => setDatePickerVisible(false)}
        mode="single"
      />

      {/* Time Picker Modal (remains outside ScrollView for full screen visibility) */}
      <TimePickerModal
        locale={enUS}
        visible={timePickerVisible}
        hours={targetDate.getHours()}
        minutes={targetDate.getMinutes()}
        onConfirm={({ hours, minutes }) => {
          const newDate = new Date(targetDate);
          newDate.setHours(hours);
          newDate.setMinutes(minutes);
          setTargetDate(newDate);
          setTimePickerVisible(false);
        }}
        onDismiss={() => setTimePickerVisible(false)}
      />

      {/* Edit Micro Goal Modal (remains outside ScrollView) */}
      <Modal visible={editModalVisible} transparent animationType="fade" onRequestClose={() => setEditModalVisible(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalView}>
            <Text style={styles.modalTitle}>Edit Micro Goal</Text>
            <TextInput style={styles.modalInput} value={editTitle} onChangeText={setEditTitle} />

            <TouchableOpacity style={[styles.dateButton, styles.modalDateTimeButton]} onPress={() => setEditDatePickerVisible(true)}>
              <Text style={styles.modalDateTimeText}>Edit Date: {formatDateString(editDate)}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.dateButton, styles.modalDateTimeButton]} onPress={() => setEditTimePickerVisible(true)}>
              <Text style={styles.modalDateTimeText}>Edit Time: {formatTime(editDate)}</Text>
            </TouchableOpacity>

            <DatePickerModal
              locale={enUS}
              visible={editDatePickerVisible}
              date={editDate}
              onConfirm={({ date }) => {
                const newDate = new Date(editDate);
                newDate.setFullYear(date.getFullYear(), date.getMonth(), date.getDate());
                setEditDate(newDate);
                setEditDatePickerVisible(false);
              }}
              onDismiss={() => setEditDatePickerVisible(false)}
              mode="single"
            />

            <TimePickerModal
              locale={enUS}
              visible={editTimePickerVisible}
              hours={editDate.getHours()}
              minutes={editDate.getMinutes()}
              onConfirm={({ hours, minutes }) => {
                const newDate = new Date(editDate);
                newDate.setHours(hours);
                newDate.setMinutes(minutes);
                setEditDate(newDate);
                setEditTimePickerVisible(false);
              }}
              onDismiss={() => setEditTimePickerVisible(false)}
            />

            <CustomButton title="Save Changes" onPress={saveEdit} style={{ marginTop: 15, backgroundColor: styles.colors.primary }} />
            <CustomButton title="Cancel" onPress={() => setEditModalVisible(false)} style={{ marginTop: 8, backgroundColor: styles.colors.placeholder }} />
          </View>
        </View>
      </Modal>

      {/* Today's Tasks Modal (remains outside ScrollView) */}
      <Modal visible={todayTasksModalVisible} transparent animationType="fade" onRequestClose={() => setTodayTasksModalVisible(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalView}>
            <Text style={styles.modalTitle}>Today's Tasks ({todayTasks.length})</Text>
            {todayTasks.length === 0 ? (
              <Text style={styles.emptyListText}>No incomplete tasks scheduled for today!</Text>
            ) : (
              <FlatList 
                data={todayTasks} 
                renderItem={renderTodayTask} 
                keyExtractor={item => item.id.toString()} 
                style={styles.modalFlatList}
              />
            )}
            <CustomButton title="Close" onPress={() => setTodayTasksModalVisible(false)} style={{ marginTop: 20, width: '100%', backgroundColor: styles.colors.secondary }} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

// STYLES - REFINED FOR PROFESSIONALISM AND ALIGNMENT
const styles = StyleSheet.create({
  colors: {
    primary: '#2980B9', // Strong Blue (Main actions)
    secondary: '#34495E', // Dark Slate (Text/Headers/Close)
    success: '#27AE60', // Emerald Green (Completed/Check)
    warning: '#F39C12', // Orange (Edit)
    danger: '#E74C3C', // Red (Delete)
    info: '#3498DB', // Light Blue (Today's tasks)
    background: '#F4F7F9', // Light Background
    card: '#FFFFFF',
    border: '#DCE4EC',
    placeholder: '#95A5A6', // Grey for cancel/placeholders
  },
  container: { 
    flex: 1, 
    backgroundColor: '#F4F7F9',
  },
  scrollContent: {
    padding: 15,
    paddingBottom: 20, // Adjusted padding since the input area is now inside
  },

  // Goal Card Styles
  card: { 
    backgroundColor: '#FFF', 
    padding: 20, 
    borderRadius: 12, 
    marginBottom: 20, 
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  goalTitle: { 
    fontWeight: '800', 
    fontSize: 24, 
    marginBottom: 8,
    color: '#34495E',
  },
  goalDescription: { 
    fontSize: 15, 
    marginBottom: 12, 
    color: '#7F8C8D',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F4F7F9',
  },
  goalDateText: { 
    fontSize: 14, 
    fontStyle: 'italic', 
    color: '#555',
    marginLeft: 8,
    fontWeight: '500',
  },

  // Micro Goal List Styles
  listHeader: {
    fontSize: 18,
    fontWeight: '700',
    color: '#34495E',
    marginBottom: 10,
    marginTop: 5,
  },
  microGoalRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#FFF',
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#DCE4EC',
  },
  checkButton: {
    paddingRight: 10,
  },
  microGoalContent: {
    flex: 1,
    paddingRight: 10,
  },
  microGoalTitle: { 
    fontSize: 15, 
    color: '#34495E',
    fontWeight: '600',
  },
  microGoalDate: { 
    fontSize: 11, 
    color: '#7F8C8D',
    marginTop: 2,
  },
  completedText: { 
    textDecorationLine: 'line-through', 
    color: '#95A5A6',
    fontWeight: 'normal',
  },
  actionIcon: {
    marginLeft: 10,
    padding: 5,
  },
  emptyListText: {
    textAlign: 'center',
    paddingVertical: 20,
    fontSize: 15,
    color: '#7F8C8D',
    fontStyle: 'italic',
  },

  // Add Goal Area Styles (Now inside ScrollView)
  addGoalArea: {
    backgroundColor: '#FFF',
    padding: 15,
    borderRadius: 12,
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  addGoalHeader: {
    fontSize: 17,
    fontWeight: '700',
    color: '#34495E',
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F4F7F9',
    paddingBottom: 5,
  },
  input: { 
    backgroundColor: '#F7F9FC', 
    borderWidth: 1,
    borderColor: '#DCE4EC',
    padding: 15, 
    borderRadius: 10, 
    marginBottom: 10,
    fontSize: 16,
    color: '#34495E',
  },
  dateTimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 10,
  },
  dateButton: { 
    paddingVertical: 12, 
    borderRadius: 10, 
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  dateTimeButton: {
    flex: 1,
    backgroundColor: '#ECF0F1',
    borderWidth: 1,
    borderColor: '#DCE4EC',
  },
  dateTimeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#34495E',
    marginLeft: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  smallActionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#2980B9',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButton: {
    backgroundColor: '#27AE60', // Success color for 'Add'
  },
  smallActionButtonText: { 
    color: '#FFF', 
    fontWeight: '700', 
    fontSize: 14,
    marginLeft: 5,
  },
  buttonIcon: {
    marginRight: 5,
  },
  
  // Modal Styles
  modalContainer: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center', 
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  modalView: { 
    backgroundColor: '#FFF', 
    padding: 25, 
    borderRadius: 15, 
    width: '85%', 
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: { 
    fontSize: 20, 
    fontWeight: '700', 
    marginBottom: 18,
    color: '#34495E',
  },
  modalInput: { 
    backgroundColor: '#F7F9FC', 
    borderWidth: 1,
    borderColor: '#DCE4EC',
    padding: 15, 
    width: '100%', 
    borderRadius: 10, 
    marginVertical: 10,
    fontSize: 16,
    color: '#34495E',
  },
  modalDateTimeButton: {
    width: '100%',
    marginBottom: 10,
    backgroundColor: '#ECF0F1',
    borderColor: '#DCE4EC',
  },
  modalDateTimeText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#34495E',
  },
  modalFlatList: {
    width: '100%',
    maxHeight: 300,
    paddingHorizontal: 5,
  }
});