<script>

import subjectsData from '../../server/data/the_subjects.json';

    export default {
  name: 'OneSubject',
  props: {
    lang: String,
    uiLabels:Object,
    selected: String,
    usedSubjects: {
      type: Array,
      default: () => []
    },
    disabled: {
      type: Boolean,
      default: false
    }
  },
  data: function () {
  return {
    subjects: Object.keys(subjectsData),
    subjectsByCategory: subjectsData,
    selectedSubject: this.selected,
    };
  },
  watch: {
    selected: function (value) {
      this.selectedSubject = value;
    }
  },

  mounted: function () {
    this.$emit('subjects-loaded', this.subjects.length);
  },
  
  methods: {
    subjectLabel:function (subject) {
      const labelKeys = {
        "Matematik": "subject1",
        "Fysik": "subject2",
        "Kemi & material": "subject3",
        "Biologi & bioteknik": "subject4",
        "Datavetenskap": "subject5",
        "Elektronik": "subject6",
        "Energi & miljö": "subject7",
        "Ekonomi & samhälle": "subject8"
      };
      return this.uiLabels?.[labelKeys[subject]] ||
      subject;
    },
    chooseSubject: function (subject) {
      if (this.disabled || this.usedSubjects.includes(subject)) {
        return;
      }
      this.selectedSubject = subject;
      this.$emit('choose', {
        name: subject,
      });
    }
  }
};

</script>

<template>
    <div class="buttonSubjects">
      <button
        v-for="subject in subjects"
        :key="subject"
        type="button" 
        class="small_btn"
        :class="{ 
          active: selectedSubject === subject,
          used: usedSubjects.includes(subject)
          }"
          :disabled="disabled || usedSubjects.includes(subject)"
        @click="chooseSubject(subject)">
        {{ subjectLabel(subject) }}
        </button>
    </div>
</template>


<style scoped>
.buttonSubjects {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}
.buttonsubjects button.used {
  background-color: red;
}

.small_btn {
    min-height: 50px;
    margin: 10px;
    gap: 10px;
}

.small_btn.active {
  background: #fff6cc;
  color: #280000;
  box-shadow:
    0 0 12px rgba(255, 223, 100, 0.9),
    inset 0 -5px 0 rgba(120, 20, 30, 0.25),
    0 6px 0 #4a0812;
}

.small_btn:hover {
    background-color: #fff6cc;
}
</style>