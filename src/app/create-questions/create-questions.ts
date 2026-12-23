import { Component } from '@angular/core';
import { javascriptInterviewQuestions } from './javascript-interview-questions';
import * as interfaces from '../../interfaces/common.interface'
import { Http } from '../services/http/http';

@Component({
  selector: 'app-create-questions',
  imports: [],
  templateUrl: './create-questions.html',
  styleUrl: './create-questions.scss',
})
export class CreateQuestions {

  localQuestionList: interfaces.InterviewQuestion[];

  constructor(private httpService: Http) {
    this.localQuestionList = javascriptInterviewQuestions;
  }

  updateQuestions() {
    this.localQuestionList.forEach(ele => {
      this.httpService.createQuestion(ele).subscribe({
        next : (ele) => {
          console.log('RES', ele)
        }, error : (err) => {
          console.log('error', err)
        }, complete : () => {
          console.log('complete')
        }
      })
    })
  }
}
